import { passkeyView } from './views/passkey-view.mjs';
import { languages, preferredLanguage } from './views/locale.mjs';
import { translations } from './copy.mjs';

const origin = 'https://auth.dottape.dev';
const issuer = 'https://dottape.dev';
const community = 'https://community.dottape.dev';
const start = community + '/api/identity/start';
const callback = community + '/api/identity/callback';
const key = value => /^[A-Za-z0-9_-]{43}$/.test(value ?? '');
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const css = `
* { box-sizing:border-box }
body { margin:0; color:var(--ink); background:var(--paper); font:1rem/1.5 var(--sans) }
.dt-frame { max-width:42rem; padding-block:clamp(1.5rem,7vh,5rem) 2rem }
header,footer { display:flex; align-items:center; justify-content:space-between; gap:1rem; flex-wrap:wrap }
header { padding-bottom:1.2rem; border-bottom:var(--plate-rule) }
main { margin-block:clamp(2rem,7vh,4rem); overflow-wrap:anywhere }
h1 { margin:0; font-size:clamp(2.4rem,9vw,4rem); letter-spacing:var(--display-tracking); line-height:1.04; text-wrap:balance }
p,footer { color:var(--soft) }
footer { border-top:1px solid var(--rule); padding-top:1rem; font-size:.875rem }
form { display:grid; gap:1rem; margin-block:1.8rem 1rem }
label { font-weight:600 }
input { display:block; min-height:var(--field-height); width:100%; min-width:0; margin-top:.5rem; border:var(--plate-rule); background:var(--paper); color:inherit; border-radius:0; padding:.7rem; font:1rem var(--mono) }
input[name=code] { letter-spacing:.25em }
button:focus-visible,input:focus-visible,a:focus-visible { outline:2px solid var(--accent); outline-offset:3px }
a { color:inherit; text-underline-offset:.2em }
.dt-languages form { display:flex; margin:0; gap:0 }
.dt-languages button { font:inherit; color:inherit; text-transform:uppercase; min-width:2.55rem; min-height:44px; border:0; background:none; cursor:pointer }
.dt-languages button[aria-current],.dt-languages button:hover { text-decoration:underline; text-underline-offset:.25rem }
[role=alert] { color:var(--error); font-weight:bold }
`;

const flowCookie = '__Host-dottape-community';
const lifetime = 600;
const now = () => Math.floor(Date.now() / 1000);

function activeFlow(request) {
  const values = (request.headers.get('cookie') || '').split(/;\s*/).filter(pair => pair.startsWith(flowCookie + '='));
  if (values.length !== 1) return null;
  const [state, challenge, lang, flow, expires, extra] = values[0].slice(flowCookie.length + 1).split('.');
  if (extra !== undefined || !key(state) || !key(challenge) || !key(flow) || !Object.hasOwn(translations, lang) ||
      !/^\d{10}$/.test(expires) || +expires <= now() || +expires > now() + lifetime) return null;
  return { state, challenge, lang, flow, expires: +expires };
}

function redirect(headers, { state, challenge, lang, flow, expires }) {
  const value = [state, challenge, lang, flow, expires].join('.');
  return new Response(null, { status: 303, headers: { ...headers, location: '/community',
    'set-cookie': `${flowCookie}=${value}; Path=/; Max-Age=${expires - now()}; Secure; HttpOnly; SameSite=Lax` } });
}

async function bodyText(request, limit) {
  if (!request.body || Number(request.headers.get('content-length')) > limit) return null;
  let text = '';
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  for await (const chunk of request.body) {
    if ((size += chunk.length) > limit) return null;
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

async function readForm(request) {
  const fields = new URLSearchParams(await bodyText(request, 4096));
  if (fields.size > 4 || fields.size !== new Set(fields.keys()).size ||
      [...fields.keys()].some(field => !['flow', 'lang', 'email', 'code', 'alias'].includes(field))) return null;
  return fields;
}

async function hostedPasskey(request, service, headers, current) {
  if (!current || request.method !== 'POST' || request.headers.get('origin') !== origin) {
    return new Response(null, { status: 403, headers });
  }
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return new Response(null, { status: 415, headers });
  }
  const input = await bodyText(request, 65536).then(JSON.parse).catch(() => null);
  if (input?.flow !== current.flow || input.challenge !== current.challenge) {
    return new Response(null, { status: 403, headers });
  }
  const allowed = '__Secure-dottape.community-passkey-' + current.challenge + '=';
  const cookie = (request.headers.get('cookie') || '').split(/;\s*/).find(pair => pair.startsWith(allowed));
  try {
    return await service.hostedPasskey(new Request(request.url, {
      method: 'POST', headers: { origin, 'content-type': 'application/json',
        'cf-connecting-ip': request.headers.get('cf-connecting-ip') || '', ...(cookie ? { cookie } : {}) },
      body: JSON.stringify({ challenge: current.challenge, response: input.response }),
    }));
  } catch {
    return new Response(null, { status: 503, headers });
  }
}

export async function handle(request, service, blueprint, hub) {
  const url = new URL(request.url);
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))));
  const headers = {
    'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store',
    'referrer-policy': 'strict-origin', 'x-robots-tag': 'noindex, nofollow, noarchive',
    'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff',
    'strict-transport-security': 'max-age=31536000',
    'content-security-policy': `default-src 'none'; script-src 'nonce-${nonce}'; connect-src 'self'; style-src 'nonce-${nonce}'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self' ${community}`,
  };
  if (url.origin !== origin) return new Response(null, { status: 404, headers });
  const current = activeFlow(request);
  if (url.pathname.startsWith('/api/passkey/')) return hostedPasskey(request, service, headers, current);
  const get = request.method === 'GET';
  if (get && url.pathname === '/favicon.svg') {
    return new Response(hub, { headers: { ...headers, 'content-type': 'image/svg+xml' } });
  }
  if (get && url.pathname === '/') return new Response(null, { status: 303, headers: { ...headers, location: url.search ? start : origin + '/sign-in' } });
  const entry = url.pathname === '/login';
  if (!entry && url.pathname !== '/community') return new Response(null, { status: 404, headers });
  if (!get && (entry || request.method !== 'POST')) return new Response(null, { status: 405, headers });
  const choice = entry ? url.searchParams.get('lang') : current?.lang;
  const lang = Object.hasOwn(translations, choice) ? choice : preferredLanguage(request.headers.get('accept-language'));
  headers['content-language'] = lang;
  const t = translations[lang];
  const page = (title, body, status = 200, navigation = '') => new Response(`<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · DotTape</title><link rel="icon" href="/favicon.svg"><style nonce="${nonce}">${blueprint}${css}</style></head>
<body><div class="dt-frame"><header><span class="dt-brand" aria-label="DotTape"><span>.</span>tape</span>
${navigation || '<span class="dt-hatched dt-kicker">Community</span>'}</header>
<main><h1>${title}</h1>${body}</main>
<footer><span class="dt-kicker">auth.dottape.dev</span><a href="${issuer}${lang === 'en' ? '' : '/' + lang}/privacy/">${t.privacy}</a></footer>
</div></body></html>`, { status, headers });

  const expired = () => page(t.title, `<p>${t.expired}</p><a class="dt-action" href="${start}">${t.resume}</a>`, 400);
  if (entry) {
    const state = url.searchParams.get('state'), challenge = url.searchParams.get('challenge');
    if (!key(state) || !key(challenge) || url.searchParams.size !== (choice === null ? 2 : 3) ||
        (choice !== null && choice !== lang)) return expired();
    // Only the latest entry may continue. A different flow token invalidates
    // old forms even if both tabs started with identical Community parameters.
    const flow = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
      .replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    return redirect(headers, { state, challenge, flow, lang, expires: now() + lifetime });
  }
  if (!current || url.search) return expired();
  const { state, challenge, flow } = current;
  const guard = `<input type="hidden" name="flow" value="${flow}">`;
  const navigation = `<nav class="dt-languages" aria-label="${t.language}"><form method="post">${guard}${Object.entries(languages).map(([code, name]) =>
    `<button name="lang" value="${code}" lang="${code}" aria-label="${name}"${lang === code ? ' aria-current="page"' : ''}>${code}</button>`
  ).join('')}</form></nav>`;
  const retry = `<a href="/community">${t.change}</a>`;
  const alert = message => message ? `<p role="alert">${message}</p>` : '';
  const passkeys = passkeyView({ lang, screen: 'login', nonce, endpoint: '/api/passkey/', hosted: true, challenge, flow }) +
    `<script nonce="${nonce}">window.addEventListener('dottape-passkey', event => {
      const code = event.detail?.code;
      if (!/^[A-Za-z0-9_-]{43}$/.test(code)) return;
      const form = document.createElement('form');
      form.action = '${callback}';
      form.method = 'post';
      for (const [name, value] of Object.entries({ code, state: '${state}', lang: '${lang}' })) {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = name;
        input.value = value;
        form.append(input);
      }
      document.body.append(form);
      form.submit();
    }, { once: true });</script>`;
  const prompt = (message = '', status = 200) => page(t.title, `${passkeys}<p>${t.intro}</p>${alert(message)}
<form method="post">${guard}<label>${t.email}<input type="email" name="email" maxlength="254" autocomplete="email" autocapitalize="none" required></label>
<button class="dt-action">${t.send}</button></form>`, status, navigation);
  if (get) return prompt();
  if (request.headers.get('origin') !== origin) return new Response(null, { status: 403, headers });
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/x-www-form-urlencoded') {
    return new Response(null, { status: 415, headers });
  }

  const fields = await readForm(request).catch(() => null);
  if (fields?.get('flow') !== flow) return expired();
  if (fields.has('lang')) {
    const selection = fields.get('lang');
    if (fields.size !== 2 || !Object.hasOwn(translations, selection)) return expired();
    return redirect(headers, { ...current, lang: selection });
  }
  const email = fields.get('email')?.trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)) return prompt(t.invalid, 400);
  const code = fields.get('code');
  const alias = fields.get('alias')?.trim().normalize('NFC');
  const ip = request.headers.get('cf-connecting-ip');
  if (!ip || !/^[0-9a-f:.]{2,45}$/i.test(ip)) return prompt(t.error, 503);
  const mailbox = `${guard}<input type="hidden" name="email" value="${escape(email)}">`;
  const confirm = (message = '', status = 200) => page(t.verify, `<p>${t.sent} <strong>${escape(email)}</strong>. ${t.expires}</p>${alert(message)}
<form method="post">${mailbox}<label>${t.code}<input name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required></label>
<button class="dt-action">${t.next}</button></form>${retry}`, status);
  try {
    if (code === null && alias === undefined) {
      const response = await service.fetch(new Request(issuer + '/api/community/code?rfc=0006', {
        method: 'POST', redirect: 'manual', body: JSON.stringify({ email }),
        headers: { origin: issuer, 'content-type': 'application/json', 'cf-connecting-ip': ip },
      }));
      if (response.status === 429) return prompt(t.wait, 429);
      return response.ok ? confirm() : prompt(t.error, 503);
    }
    if (!/^\d{6}$/.test(code ?? '')) return confirm(t.wrong, 400);
    if (alias !== undefined && !/^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,31}$/u.test(alias)) return confirm(t.hint, 400);
    const result = await service.hostedVerify({ email, code, alias, challenge, ip });
    if (result?.needsAlias === true && alias === undefined) {
      return page(t.new, `<p id="hint">${t.hint}</p><form method="post" autocomplete="off">${mailbox}
<input type="hidden" name="code" value="${code}"><label>${t.public}<input name="alias" autocomplete="nickname" minlength="2" maxlength="32" aria-describedby="hint" required></label>
<button class="dt-action">${t.create}</button></form>${retry}`);
    }
    if (result?.error === 400) return confirm(t.wrong, 400);
    if (result?.error === 429) return confirm(t.wait, 429);
    if (key(result?.code)) {
      return page(t.resume, `<form action="${callback}" method="post" autocomplete="off">
<input type="hidden" name="state" value="${state}"><input type="hidden" name="code" value="${result.code}"><input type="hidden" name="lang" value="${lang}">
<button class="dt-action">${t.next}</button></form><script nonce="${nonce}">document.forms[0].submit()</script>`);
    }
  } catch {
    // Network errors must not expose addresses, codes or upstream responses.
  }
  return confirm(t.error, 503);
}
