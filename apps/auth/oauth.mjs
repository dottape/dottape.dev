import { isAppClient } from '../shared/registered-clients.mjs';
const issuer = 'https://auth.dottape.dev';
const account = 'https://account.dottape.dev';
const headers = {
  'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex',
};
const error = (status, error = 'invalid_request') => Response.json({ error }, { status, headers });

async function readForm(request) {
  if (!request.body || request.headers.has('authorization') ||
      request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/x-www-form-urlencoded') return null;
  let length = 0, text = '';
  const decoder = new TextDecoder();
  for await (const chunk of request.body) {
    if ((length += chunk.length) > 4096) return null;
    text += decoder.decode(chunk, { stream: true });
  }
  const fields = new URLSearchParams(text + decoder.decode());
  if (!fields.size || fields.size !== new Set(fields.keys()).size) return null;
  return Object.fromEntries(fields);
}

// Keep OAuth management, client registration and introspection off the public Worker.
export async function oauthGateway(request, env) {
  const { origin, pathname, search, searchParams } = new URL(request.url);
  if (origin !== issuer && origin !== account) return error(400);
  const shared = pathname.startsWith('/api/community/passkey/') || ['/return/google','/return/apple'].includes(pathname);
  if (origin === account || shared || ['/profile','/oauth/authorize','/sign-in','/account','/continue','/consent','/resume','/profile-ticket'].includes(pathname)) {
    if (origin === account && !shared && !['/', '/open', '/organizations', '/links'].includes(pathname)) return error(404);
    if (['/profile', '/oauth/authorize'].includes(pathname) && request.method !== 'GET') return error(405);
    if (search.length > 4096 || (pathname === '/profile' && search)) return error(400);
    try {
      if (origin === issuer && pathname === '/oauth/authorize' && env.APP_AUTH && isAppClient(searchParams.get('client_id'))) {
        const key = request.headers.get('cf-connecting-ip') || 'unknown';
        if (!(await env.OAUTH_LIMIT.limit({key})).success) return error(429, 'temporarily_unavailable');
        return await env.APP_AUTH.fetch(new Request(request.url));
      }
      if (origin === account && ['/organizations', '/links'].includes(pathname) && request.method === 'POST') {
        const key = request.headers.get('cf-connecting-ip') || 'unknown';
        if (!(await env.OAUTH_LIMIT.limit({ key })).success) return error(429, 'temporarily_unavailable');
      }
      if (pathname === '/profile-ticket') {
        if (request.method !== 'POST') return error(405);
        const key = request.headers.get('cf-connecting-ip') || 'unknown';
        if (!(await env.OAUTH_LIMIT.limit({ key })).success) return error(429, 'temporarily_unavailable');
        const headers = new Headers();
        for (const name of ['authorization', 'content-type', 'cf-connecting-ip']) {
          if (request.headers.has(name)) headers.set(name, request.headers.get(name));
        }
        return await env.ISSUER.identityPage(new Request(request, { headers }));
      }
      return await env.ISSUER.identityPage(request);
    } catch { return error(503, 'temporarily_unavailable'); }
  }
  if (pathname === '/.well-known/oauth-authorization-server') {
    if (request.method !== 'GET') return error(405);
    return Response.json({
      issuer, authorization_endpoint: issuer + '/oauth/authorize', token_endpoint: issuer + '/oauth/token',
      revocation_endpoint: issuer + '/oauth/revoke', response_types_supported: ['code'],
      grant_types_supported: ['authorization_code'], code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none'], revocation_endpoint_auth_methods_supported: ['none'],
      scopes_supported: ['profile', 'alias', 'organizations:read', 'memberships:read', 'members:read', 'organization-profiles:read', 'community:read', 'community:write', 'unstream:preferences'],
    }, { headers });
  }
  if (!['/oauth/token', '/oauth/revoke'].includes(pathname)) return null;
  if (request.method === 'OPTIONS' && !search && env.APP_AUTH) {
    return env.APP_AUTH.fetch(new Request(request.url, {method:'OPTIONS'}));
  }
  if (request.method !== 'POST') return error(405);
  if (search) return error(400);
  const ip = request.headers.get('cf-connecting-ip');
  try {
    if (!(await env.OAUTH_LIMIT.limit({ key: ip || 'unknown' })).success) return error(429, 'temporarily_unavailable');
    const fields = await readForm(request);
    if (!fields) return error(400);
    if (env.APP_AUTH && isAppClient(fields.client_id)) {
      return await env.APP_AUTH.fetch(new Request(request.url, {
        method:'POST', body:new URLSearchParams(fields),
      }));
    }
    const { status, body } = await env.ISSUER.oauthExchange(pathname.slice(7), fields, ip);
    return body ? Response.json(body, { status, headers }) : new Response(null, { status, headers });
  } catch {
    return error(503, 'temporarily_unavailable');
  }
}
