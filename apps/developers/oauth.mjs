import { validCallback, matchesReturn } from './callback.mjs';
import { OAuthAuthorizationServer, AuthorizationError, authorizationErrorRedirect } from '@cloudflare/workers-oauth-provider';
import { z } from '@hono/zod-openapi';

const origin = 'https://developers.dottape.dev';
const client_id = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const redirect_uri = z.string().min(1).max(512);
const authorizeQuery = z.strictObject({
  response_type: z.literal('code'), client_id, redirect_uri, scope: z.literal('profile'),
  state: z.string().regex(/^[A-Za-z0-9._~-]{22,128}$/),
  code_challenge_method: z.literal('S256'), code_challenge: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  resource: z.string().optional(),
});
const tokenForm = z.union([
  z.strictObject({
    grant_type: z.literal('authorization_code'), client_id, redirect_uri,
    code: z.string().min(1), code_verifier: z.string().regex(/^[A-Za-z0-9._~-]{43,128}$/),
    resource: z.string().optional(),
  }),
  z.strictObject({ client_id, token: z.string().min(1), token_type_hint: z.literal('access_token').optional() }),
]);

function provider(env, stage) {
  if (stage !== 'sandbox' && stage !== 'production') throw new Error('Invalid stage');
  const issuer = origin + '/' + stage;
  const resource = issuer + '/v1/me';
  const bindings = { OAUTH_KV: stage === 'sandbox' ? env.SANDBOX_OAUTH_KV : env.PRODUCTION_OAUTH_KV };
  const server = new OAuthAuthorizationServer({
    issuer, authorizeEndpoint: issuer + '/oauth/authorize', tokenEndpoint: issuer + '/oauth/token',
    resources: [resource], scopesSupported: ['profile'], refreshTokenTTL: 0, accessTokenTTL: 3600,
    allowPrivateUseRedirectUris: true,
    clientIdMetadataDocumentEnabled: false, allowTokenExchangeGrant: false, disallowPublicClientRegistration: true,
  });
  return { server, resource, bindings, api: server.getOAuthApi(bindings) };
}

export async function createClient(env, stage, name, callback) {
  if (!validCallback(callback, stage === 'sandbox')) throw new Error('Invalid callback');
  const { api } = provider(env, stage);
  const client = await api.createClient({
    clientName: name, redirectUris: [callback], grantTypes: ['authorization_code'],
    responseTypes: ['code'], tokenEndpointAuthMethod: 'none',
  });
  return client.clientId;
}

async function enabled(db, stage, id, callback) {
  const row = await db.prepare('SELECT callback FROM clients WHERE stage=? AND client_id=? AND enabled=1')
    .bind(stage, id).first();
  return row && (callback === undefined || (row.callback === callback && validCallback(callback, stage === 'sandbox')));
}

// A new membership must never restore a code or token issued before removal.
async function access(env, stage, clientId, subject) {
  if (stage === 'production') return 'production';
  const row = await env.DB.prepare(`SELECT CASE WHEN a.owner=? THEN 'owner' ELSE t.membership END AS access
    FROM clients c JOIN apps a ON c.app_id=a.id
    LEFT JOIN sandbox_testers t ON t.app_id=a.id AND t.subject=?
    WHERE c.stage='sandbox' AND c.client_id=? AND c.enabled=1`).bind(subject,subject,clientId).first();
  return row?.access ?? null;
}

async function currentAccess(env, stage, token) {
  if (stage === 'production') return true;
  return Boolean(token?.props?.membership &&
    token.props.membership === await access(env,stage,token.clientId,token.props.subject));
}

function parse(params, schema, resource) {
  const fields = Object.fromEntries(params);
  if (Object.keys(fields).length !== params.size || fields.resource !== undefined && fields.resource !== resource) return null;
  return schema.safeParse(fields).data;
}

const invalid = () => Response.json({ error: 'invalid_request' }, { status: 400 });
const redirect = path => Response.redirect(origin + path, 303);

async function authorize(request, url, env, stage, session, { api, resource }) {
  const fields = parse(url.searchParams, authorizeQuery, resource);
  if (!fields || !await enabled(env.DB, stage, fields.client_id, fields.redirect_uri)) return invalid();
  const auth = await api.parseAuthRequest(request);
  if (!session) return redirect('/account/login?next=' + encodeURIComponent(url.pathname + url.search));
  const membership = await access(env,stage,auth.clientId,session.subject);
  if (!membership) {
    const denied = authorizationErrorRedirect(auth, 'access_denied');
    return matchesReturn(auth.redirectUri, denied, true) ? Response.redirect(denied,303) : invalid();
  }
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO consents (id,subject,client_id,request,expires) VALUES (?,?,?,?,unixepoch()+600)')
    .bind(id, session.subject, auth.clientId, JSON.stringify({ stage, membership, ...auth })).run();
  const prefix = ['it', 'es', 'fr'].includes(session.lang) ? '/' + session.lang : '';
  return redirect(prefix + '/apps/?consent=' + id);
}

export async function consent(env, session, id, accept) {
  if (!session || typeof accept !== 'boolean') return null;
  const row = await env.DB.prepare(`DELETE FROM consents WHERE id=? AND subject=? AND expires>unixepoch()
    RETURNING client_id,request`).bind(id, session.subject).first();
  if (!row) return null;
  const { stage, membership, ...request } = JSON.parse(row.request);
  if (!membership || membership !== await access(env,stage,row.client_id,session.subject)) return null;
  if (request.clientId !== row.client_id || !await enabled(env.DB, stage, row.client_id, request.redirectUri)) return null;
  const checkedReturn = url => matchesReturn(request.redirectUri, url, stage === 'sandbox') ? url : null;
  if (!accept) return checkedReturn(authorizationErrorRedirect(request, 'access_denied'));
  // The provider includes userId in opaque codes and tokens. Never use the portal subject there.
  const input = new TextEncoder().encode(JSON.stringify([stage, row.client_id, session.subject]));
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', input));
  const userId = btoa(String.fromCharCode(...digest)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  const alias = stage === 'sandbox' ? 'Sandbox Reader' : session.alias.includes('@') ? 'Reader' : session.alias;
  const { api } = provider(env, stage);
  const { redirectTo } = await api.completeAuthorization({
    request, userId, metadata: {}, scope: ['profile'],
    props: { membership, subject: session.subject, grantId: session.grantId, alias },
  });
  return checkedReturn(redirectTo);
}

async function exchange(request, env, ctx, stage, { server, resource, bindings }) {
  if (!request.body || request.headers.has('authorization') ||
    request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/x-www-form-urlencoded') return invalid();
  let bytes = 0;
  const chunks = [];
  for await (const chunk of request.body) {
    if ((bytes += chunk.length) > 4096) return invalid();
    chunks.push(chunk);
  }
  const params = new URLSearchParams(await new Blob(chunks).text());
  const fields = parse(params, tokenForm, resource);
  if (!fields || !await enabled(env.DB, stage, fields.client_id, fields.redirect_uri)) return invalid();
  const response = await server.fetch(new Request(request.url, { method: 'POST', body: params }), bindings, ctx);
  if (stage === 'sandbox' && fields.code && response.ok) {
    const { access_token } = await response.clone().json();
    const token = await server.validateToken(resource, access_token, bindings);
    if (!await currentAccess(env, stage, token)) return Response.json({ error:'invalid_grant' }, {status:400});
  }
  return response;
}

async function profile(request, env, stage, { server, resource, bindings }) {
  const bearer = /^Bearer (\S{1,1024})$/i.exec(request.headers.get('authorization'))?.[1];
  const token = bearer && await server.validateToken(resource, bearer, bindings);
  if (!token || !await currentAccess(env, stage, token) || !token.scope.includes('profile') || !await enabled(env.DB, stage, token.clientId) ||
    !await env.ISSUER.developersActive({ subject: token.props.subject, grantId: token.props.grantId })) {
    return Response.json({ error: 'invalid_token' }, { status: 401, headers: { 'WWW-Authenticate': 'Bearer' } });
  }
  return Response.json({ subject: token.userId, alias: token.props.alias });
}

export async function oauthFetch(request, env, ctx, session) {
  const url = new URL(request.url);
  const discovery = /^\/\.well-known\/oauth-authorization-server\/(sandbox|production)$/.exec(url.pathname);
  const endpoint = /^\/(sandbox|production)\/(oauth\/authorize|oauth\/token|v1\/me)$/.exec(url.pathname);
  if (!discovery && !endpoint) return null;
  const stage = (discovery || endpoint)[1];
  const route = endpoint?.[2];
  const cors = route === 'oauth/token' || route === 'v1/me';
  const method = route === 'oauth/token' ? 'POST' : 'GET';
  let response;
  try {
    if (url.origin !== origin || request.url.length > 4096 || (route !== 'oauth/authorize' && url.search)) response = invalid();
    else if (cors && request.method === 'OPTIONS') response = new Response(null, { status: 204 });
    else if (request.method !== method) response = new Response(null, { status: 405, headers: { Allow: method } });
    else {
      const oauth = provider(env, stage);
      if (discovery) {
        const metadata = await oauth.server.fetch(request, oauth.bindings, ctx);
        response = Response.json({ ...await metadata.json(), grant_types_supported: ['authorization_code'],
          token_endpoint_auth_methods_supported: ['none'] });
      } else if (route === 'oauth/authorize') response = await authorize(request, url, env, stage, session, oauth);
      else if (route === 'oauth/token') response = await exchange(request, env, ctx, stage, oauth);
      else response = await profile(request, env, stage, oauth);
    }
  } catch (error) {
    response = error instanceof AuthorizationError ? invalid() : Response.json({ error: 'temporarily_unavailable' }, { status: 503 });
  }
  const result = new Response(response.body, response);
  result.headers.set('Cache-Control', 'no-store');
  result.headers.set('Referrer-Policy', 'no-referrer');
  if (cors) {
    result.headers.set('Access-Control-Allow-Origin', '*');
    result.headers.set('Access-Control-Allow-Methods', method + ', OPTIONS');
    result.headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    result.headers.delete('Access-Control-Allow-Credentials');
  }
  return result;
}
