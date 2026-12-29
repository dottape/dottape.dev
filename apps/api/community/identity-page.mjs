import { betterAuth } from 'better-auth';
import { oneTimeToken } from 'better-auth/plugins/one-time-token';
import { options, verifiedIdentity } from './auth.mjs';
import { isRegisteredCallback, oauthPage } from './oauth.mjs';
import { passkeyRequest } from './passkeys.mjs';
import { issueTicket, redeemTicket } from './profile-ticket.mjs';
import { editableProfiles, saveLinks } from './profile-links.mjs';
import { changeOrganization, organizations } from './organizations.mjs';
import { render } from '../../auth/views/oauth-view.mjs';
import { languages, preferredLanguage } from '../../auth/views/locale.mjs';
import { rememberProvider, providerReturn } from './provider-return.mjs';

const site = 'https://dottape.dev';
const issuer = 'https://auth.dottape.dev';
const account = 'https://account.dottape.dev';
const pages = site + '/api/community/oauth/';
const flowName = '__Host-dottape-flow';
const redirect = location => new Response(null, { status: 303, headers: { location } });
const fail = (status = 400) => new Response(null, { status });
const secured = (name, value, ttl) => name + '=' + value + '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=' + ttl;

function flow(response, query) {
  const value = encodeURIComponent(query);
  if (value.length > 3600) return fail();
  response.headers.append('set-cookie', secured(flowName, value, value ? 600 : 0));
  response.headers.append('set-cookie', secured('__Host-dottape-approval', '', 0));
  return response;
}

// Only the issuer can transfer an existing browser session. Keep its original
// creation time and scope each plugin lookup to one destination.
function bridge(env, destination) {
  const config = options(env);
  const plugin = oneTimeToken({ expiresIn: 1, disableClientRequest: true,
    storeToken: { type: 'custom-hasher', async hash(token) {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(destination + ':' + token));
      return btoa(String.fromCharCode(...new Uint8Array(digest)));
    } },
  });
  return betterAuth({ ...config, plugins: [...config.plugins, plugin] }).api;
}

function formPage(action, input, script) {
  const nonce = crypto.randomUUID();
  // strict-origin preserves Origin on a cross-host POST without exposing paths.
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>DotTape</title><form method="post" action="${action}">${input}<noscript><button>Continue</button></noscript></form>
<script nonce="${nonce}">${script}</script></html>`, { headers: {
    'content-type': 'text/html; charset=utf-8', 'referrer-policy': 'strict-origin',
    'content-security-policy': `default-src 'none'; script-src 'nonce-${nonce}'; base-uri 'none'; frame-ancestors 'none'`,
  } });
}

async function transfer(request, env, destination) {
  const { token } = await bridge(env, destination).generateOneTimeToken({ headers: request.headers });
  if (!/^[a-zA-Z0-9_-]{32}$/.test(token)) return fail(503);
  return formPage(destination, `<input type="hidden" name="token" value="${token}">`, 'document.forms[0].submit()');
}

async function accept(request, env, destination) {
  const form = await body(request);
  const token = form?.get('token');
  if (form?.size !== 1 || !/^[a-zA-Z0-9_-]{32}$/.test(token)) return fail();
  const headers = new Headers({ origin: site });
  const result = await bridge(env, destination).verifyOneTimeToken({ body: { token }, headers, asResponse: true });
  if (!result.ok || !result.headers.getSetCookie().length) return fail();
  const current = await verifiedIdentity(request, env);
  if (current && (await result.json()).user?.id !== current.subject) return fail(409);
  const response = redirect(destination === account + '/' ? destination : issuer + '/sign-in');
  for (const cookie of result.headers.getSetCookie()) response.headers.append('set-cookie', cookie);
  return response;
}

async function body(request, maxBytes = 4096) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded') return null;
  let text = '';
  for await (const chunk of request.body ?? []) {
    if (chunk.length + text.length > maxBytes) return null;
    text += new TextDecoder().decode(chunk);
  }
  return new URLSearchParams(text);
}

async function clean(response, env, origin) {
  const location = response.headers.get('location');
  if (!location) return response;
  const target = new URL(location, site);
  const next = new Response(null, { status: response.status, headers: response.headers });
  if (target.origin === 'https://accounts.google.com' || target.origin === 'https://appleid.apple.com') {
    if (!await rememberProvider(env, target, origin)) return fail(503);
    return next;
  }
  if (location.startsWith(pages)) {
    const route = target.pathname.split('/').pop();
    if (route === 'profile') {
      if (target.searchParams.has('error')) next.headers.append('set-cookie', secured('__Host-dottape-interrupted', '1', 60));
      next.headers.set('location', origin === account ? account + '/' : issuer + '/sign-in');
      return next;
    }
    const path = { login: '/sign-in', consent: '/consent', authorize: '/resume' }[route];
    if (!path || !target.search) return fail();
    next.headers.set('location', issuer + path);
    return flow(next, target.search.slice(1));
  }
  if (isRegisteredCallback(target)) return flow(next, '');
  return fail();
}

// Only the profile editor accepts multipart uploads. Bound the bytes before
// asking the runtime to parse the form, including chunked requests.
async function accountForm(request, links) {
  const type = request.headers.get('content-type') ?? '';
  let fields;
  if (!links && type.startsWith('multipart/form-data;')) {
    let length = 0;
    const chunks = [];
    for await (const chunk of request.body ?? []) {
      if ((length += chunk.byteLength) > 160 * 1024) return null;
      chunks.push(chunk);
    }
    fields = await new Response(new Blob(chunks), { headers: { 'content-type': type } }).formData().catch(() => null);
    if (fields?.get('action') !== 'saveProfile') return null;
  } else {
    // Up to 12 addresses of 400 characters plus form encoding and controls.
    fields = await body(request, links ? 16 * 1024 : 4096);
  }
  if (!fields) return null;
  const form = Object.create(null);
  for (const [key, value] of fields) {
    if (key !== 'logo' && typeof value !== 'string') return null;
    if (key === 'types') (form.types ??= []).push(value);
    else if (Object.hasOwn(form, key)) return null;
    else form[key] = value;
  }
  return form;
}

// Account-only forms have their own nonce so they never consume an OAuth
// approval. The dispatcher checks the exact account origin before any POST.
async function settingsPage(request, env, path) {
  const identity = await verifiedIdentity(request, env);
  if (!identity) return redirect(issuer + '/account');
  const links = path === '/links';
  const nonceName = links ? '__Host-dottape-links' : '__Host-dottape-organizations';
  const langName = '__Host-dottape-language';
  const cookie = name => request.headers.get('cookie')?.split(/;\s*/).find(x => x.startsWith(name + '='))?.slice(name.length + 1);
  let lang = cookie(langName);
  let invalid = false;
  if (request.method === 'POST') {
    const form = await accountForm(request, links);
    if (!form) return fail();
    if (!form.csrf || form.csrf !== cookie(nonceName)) return fail(403);
    if (form.action === 'language') {
      if (!Object.hasOwn(languages, form.lang)) return fail();
      lang = form.lang;
    } else {
      invalid = !await (links ? saveLinks : changeOrganization)(env.DB, identity.subject, form);
    }
    if (!invalid) {
      const target = links && form.action === 'saveLinks' ? '#links-' + form.handle : '';
      const result = redirect(account + path + target);
      result.headers.append('set-cookie', secured(nonceName, '', 0));
      if (form.action === 'language') result.headers.append('set-cookie', secured(langName, lang, 86400 * 30));
      return result;
    }
  }
  if (!Object.hasOwn(languages, lang)) lang = preferredLanguage(request.headers.get('accept-language'));
  const csrf = crypto.randomUUID();
  const data = links ? { profiles: await editableProfiles(env.DB, identity.subject) } : await organizations(env.DB, identity.subject);
  const html = render({ screen: links ? 'links' : 'organizations', lang, blueprint: env.AUTH_BLUEPRINT, csrf, organizationData: { ...data, invalid } });
  return new Response(html, { status: invalid ? 409 : 200, headers: {
    'content-type': 'text/html; charset=utf-8', 'content-language': lang,
    'referrer-policy': 'same-origin', 'set-cookie': secured(nonceName, csrf, 600),
    'content-security-policy': "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
  } });
}

async function dispatch(request, env) {
  const { origin, pathname: path, search } = new URL(request.url);
  const post = request.method === 'POST';
  const source = request.headers.get('origin');
  if (!post && request.method !== 'GET') return fail(405);
  if (origin === site && path === '/sign-in' && !post && !search) {
    return await verifiedIdentity(request, env) ? transfer(request, env, issuer + '/continue') : redirect(issuer + '/sign-in');
  }
  if (![account, issuer].includes(origin)) return fail(404);
  if (path.startsWith('/api/community/passkey/')) return passkeyRequest(request, env, false, origin);
  if (path === '/return/google' || path === '/return/apple') {
    if (post) return fail(405);
    return clean(await providerReturn(request, env), env, origin);
  }
  const initial = origin === issuer && path === '/oauth/authorize';
  if (search && !initial) return fail();
  if (origin === issuer && path === '/profile-ticket') return issueTicket(request, env);
  if (origin === issuer && path === '/continue') {
    if (!post || source !== site) return fail(403);
    return accept(request, env, issuer + '/continue');
  }
  if (origin === account && path === '/' && post && source === issuer) return accept(request, env, account + '/');
  if (post && source !== origin) return fail(403);
  let page;
  if (origin === account) {
    if (path === '/organizations' || path === '/links') return settingsPage(request, env, path);
    if (path === '/open' && !post) {
      return formPage('/', '<input type="hidden" name="ticket">', `
        const ticket = location.hash.slice(1);
        history.replaceState(null, '', '/');
        if (/^[A-Za-z0-9_-]{43}$/.test(ticket)) {
          document.forms[0].elements.ticket.value = ticket;
          document.forms[0].submit();
        } else location.replace('/');`);
    }
    if (path !== '/') return fail(404);
    if (post) {
      const fields = await body(request.clone());
      if (!fields) return fail();
      if (fields.has('ticket')) return fields.size === 1 ? redeemTicket(request, env, fields.get('ticket')) : fail();
    }
    if (!await verifiedIdentity(request, env)) return redirect(issuer + '/account');
    page = 'profile';
  } else if (initial) {
    if (post) return fail(405);
    page = 'authorize' + search;
  } else if (path === '/profile' && !post) {
    return redirect(account + '/');
  } else if (path === '/account' && !post) {
    const response = await verifiedIdentity(request, env) ? await transfer(request, env, account + '/') : redirect(issuer + '/sign-in');
    return flow(response, '');
  } else {
    if (!['/sign-in', '/consent', '/resume'].includes(path) || (path === '/resume' && post)) return fail(404);
    const cookie = request.headers.get('cookie')?.split(/;\s*/).find(v => v.startsWith(flowName + '='));
    const query = cookie ? decodeURIComponent(cookie.slice(flowName.length + 1)) : '';
    if (!query) {
      if (path !== '/sign-in') return redirect(issuer + '/account');
      if (await verifiedIdentity(request, env)) return transfer(request, env, account + '/');
      page = 'profile';
    } else {
      page = ({ '/sign-in': 'login', '/consent': 'consent', '/resume': 'authorize' })[path] + '?' + query;
    }
  }
  // Internal dispatch only. The original origin was checked above, before
  // adapting the existing issuer's CSRF and signed OAuth query validation.
  const interrupted = !post && page === 'profile' && request.headers.get('cookie')?.split(/;\s*/).includes('__Host-dottape-interrupted=1');
  const virtual = new Request(pages + page + (interrupted ? '?error=interrupted' : ''), request);
  if (post) virtual.headers.set('origin', site);
  const result = await clean(await oauthPage(virtual, env, { hosted: true }), env, origin);
  if (interrupted) result.headers.append('set-cookie', secured('__Host-dottape-interrupted', '', 0));
  return result;
}

export async function identityPage(request, env) {
  const response = await dispatch(request, env).catch(() => fail(503));
  const result = new Response(response.body, response);
  result.headers.set('Cache-Control', 'private, no-store');
  result.headers.set('X-Robots-Tag', 'noindex');
  result.headers.set('X-Frame-Options', 'DENY');
  result.headers.set('X-Content-Type-Options', 'nosniff');
  if (!result.headers.has('referrer-policy')) result.headers.set('referrer-policy', 'no-referrer');
  return result;
}
