import { parseScopes, profileScopes, validScopes } from './scopes.mjs';
import { grantedOrganizations, selectOrganizations } from './organizations.mjs';
import { isAppClient } from '../shared/registered-clients.mjs';
import { validCallback, matchesReturn } from './callback.mjs';
import { OAuthAuthorizationServer, AuthorizationError, authorizationErrorRedirect } from '@cloudflare/workers-oauth-provider';
import { z } from '@hono/zod-openapi';

const portal = 'https://developers.dottape.dev';
const issuer = 'https://auth.dottape.dev';
const apiOrigin = 'https://api.dottape.dev';
const resource = apiOrigin + '/v1/me';
const client_id = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const redirect_uri = z.string().min(1).max(512);
const authorizeQuery = z.strictObject({
  response_type: z.literal('code'), client_id, redirect_uri, scope: z.string().transform(parseScopes).refine(Boolean),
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
  const bindings = { OAUTH_KV: stage === 'sandbox' ? env.SANDBOX_OAUTH_KV : env.PRODUCTION_OAUTH_KV };
  const server = new OAuthAuthorizationServer({
    issuer, authorizeEndpoint: issuer + '/oauth/authorize', tokenEndpoint: issuer + '/oauth/token',
    resources: [resource], scopesSupported: profileScopes, refreshTokenTTL: 0, accessTokenTTL: 3600,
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
  if (!isAppClient(client.clientId)) throw Error('Reserved account client');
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

async function permitted(db, stage, clientId, scopes) {
  if (!validScopes(scopes)) return false;
  if (stage === 'sandbox') return true;
  const row = await db.prepare(`SELECT d.scopes FROM clients c JOIN apps a ON a.id=c.app_id
    JOIN disclosures d ON d.app_id=a.id AND d.revision=a.revision
    WHERE c.client_id=? AND c.enabled=1 AND c.stage='production' AND a.stage='production'`).bind(clientId).first();
  const declared = JSON.parse(row?.scopes ?? '[]');
  return scopes.every(scope => declared.includes(scope));
}

async function currentAccess(env, stage, token, includeMembers = false) {
  const props = token?.props;
  if (!props?.appGrantId || !props.membership || !props.subject || !props.grantId) return false;
  const grant = await env.DB.prepare(`SELECT scopes FROM grants WHERE id=? AND subject=?
    AND client_id=? AND revoked IS NULL`).bind(props.appGrantId, props.subject, token.clientId).first();
  const active = grant?.scopes === JSON.stringify(token.scope) &&
    await clientStage(env.DB, token.clientId) === stage &&
    await permitted(env.DB, stage, token.clientId, token.scope) &&
    props.membership === await access(env, stage, token.clientId, props.subject) &&
    await env.ISSUER.developersActive({ subject: props.subject, grantId: props.grantId });
  if (!active) return null;
  if (!token.scope.includes('organizations:read')) return {};
  const organizations = await grantedOrganizations(env, stage, token, includeMembers);
  return organizations && { organizations };
}

function parse(params, schema, resource) {
  const fields = Object.fromEntries(params);
  if (Object.keys(fields).length !== params.size || fields.resource !== undefined && fields.resource !== resource) return null;
  return schema.safeParse(fields).data;
}

const invalid = () => Response.json({ error: 'invalid_request' }, { status: 400 });
const redirect = path => Response.redirect(portal + path, 303);

async function clientStage(db, id) {
  if (!id) return null;
  const row = await db.prepare(`SELECT c.stage FROM clients c JOIN apps a ON a.id=c.app_id
    WHERE c.client_id=? AND c.enabled=1 AND (c.stage='sandbox' OR a.stage='production')`).bind(id).first();
  return row?.stage;
}

async function authorize(request, url, env, session) {
  const fields = parse(url.searchParams, authorizeQuery, resource);
  const stage = await clientStage(env.DB, fields?.client_id);
  if (!stage || !await enabled(env.DB, stage, fields.client_id, fields.redirect_uri)) return invalid();
  const { api } = provider(env, stage);
  const auth = await api.parseAuthRequest(request);
  auth.scope = fields.scope;
  if (!await permitted(env.DB, stage, auth.clientId, auth.scope)) {
    return Response.json({ error: 'invalid_scope' }, { status: 400 });
  }
  if (session === undefined) return redirect('/account/authorize' + url.search);
  if (!session) return redirect('/account/login?next=' + encodeURIComponent('/account/authorize' + url.search));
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

export async function consent(env, session, id, accept, selected, organizationIds) {
  if (!session || typeof accept !== 'boolean') return null;
  const row = await env.DB.prepare(`DELETE FROM consents WHERE id=? AND subject=? AND expires>unixepoch()
    RETURNING client_id,request`).bind(id, session.subject).first();
  if (!row) return null;
  const { stage, membership, ...request } = JSON.parse(row.request);
  if (!membership || membership !== await access(env,stage,row.client_id,session.subject)) return null;
  if (request.clientId !== row.client_id || !await enabled(env.DB, stage, row.client_id, request.redirectUri)) return null;
  const checkedReturn = url => matchesReturn(request.redirectUri, url, stage === 'sandbox') ? url : null;
  if (!accept) return checkedReturn(authorizationErrorRedirect(request, 'access_denied'));
  if (!await permitted(env.DB, stage, row.client_id, request.scope)) return null;
  const scope = selected ?? request.scope;
  if (!validScopes(scope) || !scope.every(s => request.scope.includes(s))) return null;
  const share = scope.includes('organizations:read');
  if (share !== (organizationIds !== undefined)) return null;
  const organizations = share
    ? await selectOrganizations(env, session, stage, row.client_id, scope, organizationIds) : null;
  if (share && !organizations) return null;
  // The provider includes userId in opaque codes and tokens. Never use the portal subject there.
  const input = new TextEncoder().encode(JSON.stringify([stage, row.client_id, session.subject]));
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', input));
  const userId = btoa(String.fromCharCode(...digest)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  const alias = stage === 'sandbox' ? 'Sandbox Reader' : session.alias.includes('@') ? 'Reader' : session.alias;
  const { api } = provider(env, stage);
  const appGrantId = crypto.randomUUID();
  const { redirectTo } = await api.completeAuthorization({
    request, userId, metadata: {}, scope,
    props: { membership, subject: session.subject, grantId: session.grantId, appGrantId,
      ...(organizations ? { organizations } : {}), ...(scope.includes('alias') ? { alias } : {}) },
  });
  const target = checkedReturn(redirectTo);
  if (!target) return null;
  await env.DB.batch([
    env.DB.prepare('UPDATE grants SET revoked=unixepoch() WHERE client_id=? AND subject=? AND revoked IS NULL')
      .bind(row.client_id, session.subject),
    env.DB.prepare('INSERT INTO grants(id,client_id,subject,scopes) VALUES (?,?,?,?)')
      .bind(appGrantId, row.client_id, session.subject, JSON.stringify(scope)),
  ]);
  return target;
}

async function exchange(request, env, ctx) {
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
  const stage = await clientStage(env.DB, fields?.client_id);
  const revoke = new URL(request.url).pathname === '/oauth/revoke';
  if (!stage || revoke !== Boolean(fields.token) || !await enabled(env.DB, stage, fields.client_id, fields.redirect_uri)) return invalid();
  const { server, bindings } = provider(env,stage);
  const previous = revoke ? await server.validateToken(resource, fields.token, bindings) : null;
  if (revoke && previous?.clientId !== fields.client_id) return new Response(null, {status:200});
  // The provider handles revocation at its token endpoint internally.
  const response = await server.fetch(new Request(issuer + '/oauth/token', { method: 'POST', body: params }), bindings, ctx);
  if (response.ok && previous?.props?.appGrantId) {
    await env.DB.prepare('UPDATE grants SET revoked=unixepoch() WHERE id=? AND client_id=? AND revoked IS NULL')
      .bind(previous.props.appGrantId, fields.client_id).run();
  }
  if (fields.code && response.ok) {
    const { access_token } = await response.clone().json();
    const token = await server.validateToken(resource, access_token, bindings);
    if (token?.clientId !== fields.client_id || !await currentAccess(env, stage, token)) return Response.json({ error:'invalid_grant' }, {status:400});
  }
  return response;
}

async function profile(request, env) {
  const bearer = /^Bearer (\S{1,1024})$/i.exec(request.headers.get('authorization'))?.[1];
  // Opaque tokens carry no trusted environment hint. Exactly one isolated
  // namespace must validate the token for this audience and registered client.
  const matches = bearer ? await Promise.all(['sandbox','production'].map(async stage => {
    const { server, bindings } = provider(env,stage);
    const token = await server.validateToken(resource,bearer,bindings);
    return token ? {stage,token} : null;
  })) : [];
  const valid = matches.filter(Boolean);
  const {stage,token} = valid.length === 1 ? valid[0] : {};
  const access = token && await currentAccess(env, stage, token, true);
  if (!access) {
    return Response.json({ error: 'invalid_token' }, { status: 401, headers: { 'WWW-Authenticate': 'Bearer' } });
  }
  return Response.json({ subject: token.userId, ...access, ...(token.scope.includes('alias') ? {alias: token.props.alias} : {}) });
}

export async function oauthFetch(request, env, ctx, session) {
  const url = new URL(request.url);
  const profileRequest = url.origin === apiOrigin && url.pathname === '/v1/me';
  const authorizeRequest = url.origin === issuer && url.pathname === '/oauth/authorize';
  const exchangeRequest = url.origin === issuer && ['/oauth/token','/oauth/revoke'].includes(url.pathname);
  if (!profileRequest && !authorizeRequest && !exchangeRequest) return null;
  const cors = !authorizeRequest;
  const method = exchangeRequest ? 'POST' : 'GET';
  let response;
  try {
    if (request.url.length > 4096 || (!authorizeRequest && url.search)) response = invalid();
    else if (cors && request.method === 'OPTIONS') response = new Response(null, { status: 204 });
    else if (request.method !== method) response = new Response(null, { status: 405, headers: { Allow: method } });
    else if (authorizeRequest) response = await authorize(request, url, env, session);
    else if (exchangeRequest) response = await exchange(request, env, ctx);
    else response = await profile(request, env);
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
