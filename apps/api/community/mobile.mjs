import { consent, failure } from '../../auth/views/consent.mjs';
import { auth, socialProviders, verifiedAccountId } from './auth.mjs';

const clients = new Map([
  ['unstream-ios', 'app.unstream.player.ios://oauth/callback'],
  ['unstream-android', 'app.unstream.player.android://oauth/callback'],
]);
const supported = ['apple', 'google'];
const origin = env => env.COMMUNITY_ORIGIN || 'https://dottape.dev';
const encoded = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const random = () => encoded(crypto.getRandomValues(new Uint8Array(32)));
const hash = async value => encoded(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))));
const key = /^[A-Za-z0-9_-]{43}$/;
const matches = (value, pattern) => typeof value === 'string' && pattern.test(value);

export async function providers(env) {
  if (!env.DB || !(env.BETTER_AUTH_SECRET?.length >= 32)) return [];
  const enabled = socialProviders(env);
  return supported.filter(name => enabled[name]);
}

export async function profile(env, subject) {
  const { results } = await env.DB.prepare("SELECT DISTINCT providerId FROM account WHERE userId = ? AND providerId IN ('apple','google') ORDER BY providerId").bind(subject).all();
  const claim = await env.DB.prepare('SELECT username FROM community_usernames WHERE account_id = ?').bind(subject).first();
  return { linkedProviders: results.map(row => row.providerId), username: claim?.username ?? null };
}

async function save(env, step, row, expires) {
  const ticket = random();
  await env.DB.prepare('INSERT INTO community_mobile (digest,step,client,provider,intent,state,challenge,subject,expires) VALUES (?,?,?,?,?,?,?,?,?)')
    .bind(await hash(ticket), step, row.client, row.provider, row.intent, row.state, row.challenge, row.subject, expires).run();
  return ticket;
}

function valid(input) {
  return clients.has(input?.client_id) && clients.get(input.client_id) === input.redirect_uri &&
    supported.includes(input.provider) && ['signup', 'login', 'link'].includes(input.intent);
}

// Only the private service binding can initiate or redeem a transaction.
export async function start(env, input) {
  if (!valid(input) || input.response_type !== 'code' || input.code_challenge_method !== 'S256' ||
      !matches(input.code_challenge, key) || !matches(input.state, /^[A-Za-z0-9._~-]{22,128}$/) ||
      !(await providers(env)).includes(input.provider)) return null;
  if (input.intent === 'link') {
    if (!matches(input.subject, /^[a-zA-Z0-9_-]{1,128}$/) || !await owner(env, input.subject)) return null;
  } else if (input.subject != null) return null;
  await env.DB.prepare('DELETE FROM community_mobile WHERE expires <= ?').bind(Date.now()).run();
  const ticket = await save(env, 'start', { client: input.client_id, provider: input.provider, intent: input.intent,
    state: input.state, challenge: input.code_challenge, subject: input.subject ?? null }, Date.now() + 600_000);
  return { url: origin(env) + '/api/community/mobile/start?ticket=' + ticket };
}

async function owner(env, id) {
  return env.DB.prepare('SELECT id,name,email FROM user WHERE id = ? AND emailVerified = 1').bind(id).first();
}

export async function redeem(env, input) {
  if (!valid(input) || input.grant_type !== 'authorization_code' || !matches(input.code, key) ||
      !matches(input.code_verifier, /^[A-Za-z0-9._~-]{43,128}$/) || !(await providers(env)).includes(input.provider)) return null;
  const row = await env.DB.prepare(`DELETE FROM community_mobile WHERE digest = ? AND step = 'code' AND expires > ?
    AND client = ? AND provider = ? AND intent = ? AND challenge = ? RETURNING subject,provider`)
    .bind(await hash(input.code), Date.now(), input.client_id, input.provider, input.intent, await hash(input.code_verifier)).first();
  if (!row) return null;
  const user = await owner(env, row.subject);
  if (!user || !await linked(env, row.provider, row.subject)) return null;
  return { issuer: origin(env), subject: user.id, alias: user.name || 'Listener', email: user.email };
}

function linked(env, provider, subject) {
  return env.DB.prepare('SELECT id FROM account WHERE userId = ? AND providerId = ?').bind(subject, provider).first();
}

function back(row, code) {
  const location = new URL(clients.get(row.client));
  location.searchParams.set('state', row.state);
  location.searchParams.set(code ? 'code' : 'error', code || 'access_denied');
  return new Response(null, { status: 303, headers: { location: location.href } });
}

function cookies(response, from) {
  for (const cookie of from.headers.getSetCookie()) response.headers.append('Set-Cookie', cookie);
  return response;
}

async function begin(request, env, row, digest) {
  if (request.method === 'GET') return consent(request, row, env.AUTH_BLUEPRINT);
  if (request.method !== 'POST' || request.headers.get('Origin') !== origin(env) ||
      request.headers.get('Content-Type')?.split(';')[0] !== 'application/x-www-form-urlencoded' ||
      !request.body || Number(request.headers.get('Content-Length')) > 256) return failure(request, 403);
  const reader = request.body.getReader();
  const buffer = new Uint8Array(256);
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (length + value.length > buffer.length) { await reader.cancel(); return failure(request, 413); }
    buffer.set(value, length);
    length += value.length;
  }
  const form = new URLSearchParams(new TextDecoder().decode(buffer.subarray(0, length)));
  const deny = form.get('choice') === 'deny';
  if (!deny && form.get('choice') !== 'allow') return failure(request, 400);
  const link = row.intent === 'link';
  let verified;
  if (link && !deny) {
    const account = await owner(env, row.subject);
    if (!account || await linked(env, row.provider, row.subject)) return failure(request, 409);
    if (!form.has('otp')) {
      const sent = await auth('code', request, env, { email: account.email });
      return sent.ok ? consent(request, row, env.AUTH_BLUEPRINT, true) : failure(request, sent.status);
    }
    verified = await auth('verify', request, env, { email: account.email, alias: 'Listener', code: form.get('otp') });
    if (!verified.ok) return failure(request, verified.status);
    const headers = new Headers(request.headers);
    headers.set('Cookie', verified.headers.getSetCookie().map(s => s.split(';')[0]).join('; '));
    request = new Request(request.url, { method: 'POST', headers });
    if (await verifiedAccountId(request, env) !== row.subject) return failure(request, 403);
  }
  const used = await env.DB.prepare("DELETE FROM community_mobile WHERE digest = ? AND step = 'start' AND expires > ? RETURNING client")
    .bind(digest, Date.now()).first();
  if (!used) return failure(request, 400);
  if (deny) return back(row);
  const ticket = await save(env, 'finish', row, row.expires);
  const cancel = await save(env, 'cancel', row, row.expires);
  const response = await auth((link ? 'link-' : '') + row.provider, request, env, {}, '0006', { ticket, cancel, intent: row.intent });
  if (!response.ok) return failure(request, response.status);
  const url = new URL((await response.json()).url);
  if (url.origin !== (row.provider === 'apple' ? 'https://appleid.apple.com' : 'https://accounts.google.com')) return failure(request, 503);
  const redirect = cookies(new Response(null, { status: 303, headers: { location: url.href, 'Referrer-Policy': 'no-referrer' } }), response);
  return verified ? cookies(redirect, verified) : redirect;
}

export async function mobile(action, request, env) {
  const url = new URL(request.url);
  const ticket = url.searchParams.get('ticket');
  if (action !== 'mobile/start' || url.origin !== origin(env) || !matches(ticket, key) || url.searchParams.size !== 1) return failure(request, 400);
  const digest = await hash(ticket);
  const row = await env.DB.prepare("SELECT * FROM community_mobile WHERE digest = ? AND step = 'start' AND expires > ?")
    .bind(digest, Date.now()).first();
  if (!row || !(await providers(env)).includes(row.provider)) return failure(request, 400);
  return begin(request, env, row, digest);
}

// Only follow a successful, server-generated Better Auth redirect. A request to
// /mobile/finish itself can never exchange an unrelated browser session.
export async function finish(response, request, env, provider) {
  const location = response.headers.get('Location');
  if (!location || !location.startsWith(origin(env) + '/api/community/mobile/')) return response;
  const url = new URL(location);
  const step = url.pathname.slice('/api/community/mobile/'.length);
  const ticket = url.searchParams.get('ticket');
  if (!['finish', 'cancel'].includes(step) || !matches(ticket, key)) return failure(request, 400);
  const row = await env.DB.prepare('DELETE FROM community_mobile WHERE digest = ? AND step = ? AND provider = ? AND expires > ? RETURNING *')
    .bind(await hash(ticket), step, provider, Date.now()).first();
  if (!row) return failure(request, 400);
  if (step === 'cancel') return cookies(back(row), response);
  if (row.intent !== 'link') {
    const headers = new Headers(request.headers);
    headers.set('Cookie', response.headers.getSetCookie().map(s => s.split(';')[0]).join('; '));
    request = new Request(request.url, { headers });
  }
  const subject = await verifiedAccountId(request, env);
  if (!subject || (row.subject && row.subject !== subject) || !await linked(env, row.provider, subject)) return back(row);
  const code = await save(env, 'code', { ...row, subject }, Date.now() + 90_000);
  return cookies(back(row, code), response);
}
