import { apiCallback, auth } from './auth.mjs';

const apex = 'https://dottape.dev';
const callback = apex + '/api/community/auth/callback/';
const hosts = new Set(['https://auth.dottape.dev', 'https://account.dottape.dev']);
const providers = new Map([
  ['https://accounts.google.com/o/oauth2/v2/auth', 'google'],
  ['https://appleid.apple.com/auth/authorize', 'apple'],
]);
const headers = { 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex, nofollow' };
const invalid = () => new Response(null, { status: 400, headers });
const stateOf = fields => fields.getAll('state').length === 1 && /^[A-Za-z0-9_-]{32}$/.test(fields.get('state'))
  ? fields.get('state') : null;

// This is only a return address. Better Auth still owns the original OAuth
// state, signature, nonce, PKCE verifier and provider exchange on the apex.
async function marker(provider, state) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(provider + ':' + state));
  return 'provider-return:' + btoa(String.fromCharCode(...new Uint8Array(digest)));
}

export async function rememberProvider(env, targetURL, origin) {
  const provider = providers.get(targetURL.origin + targetURL.pathname);
  const state = stateOf(targetURL.searchParams);
  const redirect = targetURL.searchParams.get('redirect_uri');
  if (!provider || !hosts.has(origin) || !state ||
      ![callback + provider, apiCallback + provider].includes(redirect)) return false;
  // Old markers contain just the origin. Keep each exchange bound to the URI
  // used at authorization, even if the provider switches during a session.
  const value = redirect === apiCallback + provider ? origin + '/api' : origin;
  const id = await marker(provider, state);
  const now = new Date();
  const expires = new Date(now.getTime() + 300_000);
  await env.DB.prepare(`INSERT INTO verification (id, identifier, value, expiresAt, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?)`).bind(id, id, value, expires.toISOString(), now.toISOString(), now.toISOString()).run();
  return true;
}

async function appleFields(request) {
  if (request.headers.get('origin') !== 'https://appleid.apple.com' ||
      request.headers.get('content-type')?.split(';')[0].trim() !== 'application/x-www-form-urlencoded' ||
      !request.body || Number(request.headers.get('content-length')) > 16384) return null;
  // A non-hosted callback must remain readable by the legacy handler.
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0, text = '';
  for await (const chunk of request.clone().body) {
    if ((size += chunk.length) > 16384) return null;
    text += decoder.decode(chunk, { stream: true });
  }
  return new URLSearchParams(text + decoder.decode());
}

// Never copy arbitrary provider metadata, personal details or ID tokens into
// a URL. Both providers use the authorization code exchange for identity.
function parameters(fields) {
  const result = new URLSearchParams();
  for (const name of ['state', 'code', 'error', 'iss']) {
    if (fields.getAll(name).length > 1) return null;
    if (fields.has(name)) result.set(name, fields.get(name));
  }
  if (result.has('code') === result.has('error') || result.toString().length > 4096) return null;
  return result;
}

export async function providerRelay(request, env) {
  const url = new URL(request.url);
  const address = url.origin + url.pathname;
  const api = address.startsWith(apiCallback);
  const base = api ? apiCallback : callback;
  const provider = [...providers.values()].find(id => address === base + id);
  if (!provider || !env.DB) return null;
  if (api && request.method !== (provider === 'apple' ? 'POST' : 'GET')) return null;
  let fields;
  if (request.method === 'GET') fields = url.searchParams;
  else if (provider === 'apple' && request.method === 'POST' && !url.search) {
    fields = await appleFields(request).catch(() => null);
  }
  if (!fields) return null;
  const state = stateOf(fields);
  if (!state) return null;
  const row = await env.DB.prepare('SELECT value, expiresAt FROM verification WHERE id = ?')
    .bind(await marker(provider, state)).first();
  if (!row) return null;
  const query = parameters(fields);
  const origin = [...hosts].find(host => row.value === (api ? host + '/api' : host));
  if (!query || !origin || !(Date.parse(row.expiresAt) > Date.now())) return invalid();
  return new Response(null, { status: 303, headers: { ...headers, location: origin + '/return/' + provider + '?' + query } });
}

export async function providerReturn(request, env) {
  const url = new URL(request.url);
  const provider = /^\/return\/(google|apple)$/.exec(url.pathname)?.[1];
  if (!provider || !hosts.has(url.origin)) return null;
  const state = stateOf(url.searchParams);
  const query = parameters(url.searchParams);
  const cookies = request.headers.get('cookie') || '';
  // Do not burn the marker when a newer tab replaced this host's state cookie.
  if (request.method !== 'GET' || !state || !query ||
      !cookies.split(/;\s*/).some(c => c.startsWith('__Secure-dottape.state=' + state + '.'))) return invalid();
  const row = await env.DB.prepare('DELETE FROM verification WHERE id = ? AND value IN (?, ?) AND expiresAt > ? RETURNING value')
    .bind(await marker(provider, state), url.origin, url.origin + '/api', new Date().toISOString()).first();
  if (!row) return invalid();
  const incoming = new Request(callback + provider + '?' + query, {
    headers: { cookie: cookies, 'cf-connecting-ip': request.headers.get('cf-connecting-ip') || '',
      'user-agent': request.headers.get('user-agent') || '' },
  });
  return auth('auth/callback/' + provider, incoming, env, {}, undefined, null, { apiCallback: row.value !== url.origin });
}
