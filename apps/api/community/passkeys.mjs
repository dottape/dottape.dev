import { betterAuth } from 'better-auth';
import { passkey } from '@better-auth/passkey';
import { options, freshSession } from './auth.mjs';
import { hostedSessionGrant } from './hosted.mjs';

const operations = new Map([
  ['authenticate-options', 'generate-authenticate-options'], ['authenticate', 'verify-authentication'],
  ['register-options', 'generate-register-options'], ['register', 'verify-registration'],
  ['list', 'list-user-passkeys'], ['rename', 'update-passkey'], ['delete', 'delete-passkey'],
]);
const problem = status => Response.json({ error: 'passkey_unavailable' }, { status });

async function readInput(request) {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json' || !request.body) return null;
  let length = 0, text = '';
  const decoder = new TextDecoder();
  for await (const chunk of request.body) {
    if ((length += chunk.length) > 65536) return null;
    text += decoder.decode(chunk, { stream: true });
  }
  try {
    const data = JSON.parse(text + decoder.decode());
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch { /* Invalid JSON. */ }
  return null;
}

// The Community service binding can only exchange an assertion for a one-time grant.
// Its own host-only challenge cookie never carries an issuer session.
async function handle(request, env, hosted, pageOrigin) {
  const origin = pageOrigin ?? (hosted ? 'https://auth.dottape.dev' : 'https://dottape.dev');
  const prefix = hosted ? '/api/passkey/' : '/api/community/passkey/';
  const url = new URL(request.url);
  const action = url.pathname.slice(prefix.length);
  const endpoint = operations.get(action);
  const signIn = action === 'authenticate' || action === 'authenticate-options';
  if (pageOrigin) {
    const allowed = pageOrigin === 'https://auth.dottape.dev'
      ? signIn || ['list', 'register-options', 'register'].includes(action)
      : pageOrigin === 'https://account.dottape.dev' && !signIn;
    if (hosted || !allowed) return problem(403);
  }
  if (!url.pathname.startsWith(prefix) || url.search || !endpoint || (hosted && !signIn)) return problem(404);
  if (request.method !== 'POST') return problem(405);
  if (url.origin !== origin || request.headers.get('origin') !== origin) return problem(403);
  const ip = request.headers.get('cf-connecting-ip');
  if (!ip || !/^[0-9a-f:.]{2,45}$/i.test(ip)) return problem(400);
  const input = await readInput(request);
  if (!input || (hosted && (typeof input.challenge !== 'string' || !/^[\w-]{43}$/.test(input.challenge)))) return problem(400);
  const config = options(env);
  const challengeName = hosted ? 'community-passkey-' + input.challenge : 'dottape-passkey';
  config.plugins.push(passkey({
    rpID: 'dottape.dev', rpName: 'DotTape', origin,
    authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    registration: { requireSession: true },
    advanced: { webAuthnChallengeCookie: challengeName },
  }));
  config.rateLimit.customRules['/passkey/' + endpoint] = { window: 60, max: 30 };
  const instance = betterAuth(config);
  const headers = new Headers({ origin: config.baseURL, 'cf-connecting-ip': ip });
  const cookies = request.headers.get('cookie') || '';
  if (signIn) {
    const challenge = cookies.split(/;\s*/).find(c => c.startsWith('__Secure-dottape.' + challengeName + '='));
    if (challenge) headers.set('cookie', challenge);
  } else {
    headers.set('cookie', cookies);
    const session = await instance.api.getSession({ headers });
    if (session?.user?.emailVerified !== true) return problem(401);
    if (action !== 'list' && !await freshSession(instance, request)) return problem(401);
  }
  const body = {};
  if (action === 'rename' || action === 'delete') {
    if (typeof input.id !== 'string' || !/^[\w-]{1,128}$/.test(input.id)) return problem(400);
    body.id = input.id;
  }
  if (action === 'rename' || (action === 'register' && input.name !== undefined)) {
    if (typeof input.name !== 'string' || !input.name.trim() || input.name.length > 48 || /[\x00-\x1f\x7f]/.test(input.name)) return problem(400);
    body.name = input.name.trim();
  }
  if (action === 'register' || action === 'authenticate') {
    if (!input.response || typeof input.response !== 'object' || Array.isArray(input.response)) return problem(400);
    body.response = input.response;
  }
  const generate = action.endsWith('-options');
  const get = generate || action === 'list';
  if (!get) headers.set('content-type', 'application/json');
  const result = await instance.handler(new Request(config.baseURL + config.basePath + '/passkey/' + endpoint, {
    method: get ? 'GET' : 'POST', headers, body: get ? undefined : JSON.stringify(body),
  }));
  if (!result.ok) return problem(result.status >= 500 ? 503 : result.status);
  if (generate) return result;
  if (action === 'list') {
    const rows = await result.json();
    return Response.json({ fresh: !!(await freshSession(instance, request)),
      passkeys: rows.map(({ id, name, createdAt }) => ({ id, name: name ?? '', createdAt })) });
  }
  if (action === 'authenticate') {
    const { user } = await result.json();
    if (user?.emailVerified !== true) return problem(401);
    if (hosted) {
      const grant = await hostedSessionGrant(env, result, input.challenge, ip);
      return grant.code ? Response.json(grant) : problem(503);
    }
    const response = Response.json({ ok: true });
    for (const cookie of result.headers.getSetCookie()) response.headers.append('set-cookie', cookie);
    return response;
  }
  return Response.json({ ok: true });
}

export async function passkeyRequest(request, env, hosted = false, pageOrigin) {
  const response = await handle(request, env, hosted, pageOrigin).catch(() => problem(503));
  response.headers.set('cache-control', 'private, no-store');
  response.headers.set('x-content-type-options', 'nosniff');
  return response;
}
