import { betterAuth } from 'better-auth';
import { getOAuthProviderApi, oauthProvider } from '@better-auth/oauth-provider';
import { auth, loginEmail, options, organizationModels, verifiedIdentity } from './auth.mjs';
import { preferredLanguage, languages } from '../../auth/views/locale.mjs';
import { providers, profile } from './mobile.mjs';
import { render } from '../../auth/views/oauth-view.mjs';

const issuer = 'https://auth.dottape.dev';
const site = 'https://dottape.dev';
const pages = site + '/api/community/oauth/';
const resource = 'https://community.dottape.dev';
const scopes = ['profile', 'community:read', 'community:write'];
const preferences = 'https://api.unstream.app';
const preferenceScope = 'unstream:preferences';
const extendedScopes = [...scopes, preferenceScope];
const resources = [resource, preferences];
const community = 'community-web';
const developers = 'developers-web';
const portal = 'https://developers.dottape.dev';
const studio = 'studio-web';
const editor = 'https://studio.dottape.dev';
// Keep these in sync with oauth-provider.sql and oauth-desktop.sql.
// In particular, a loopback port belongs to one client, never to the whole host.
const nativeClients = new Map([
  ['unstream-ios', { name: 'Unstream iOS', redirect: 'app.unstream.player.ios://oauth/callback' }],
  ['unstream-android', { name: 'Unstream Android', redirect: 'app.unstream.player.android://oauth/callback' }],
  ['unstream-macos', { name: 'Unstream macOS', redirect: 'app.unstream.player.macos://oauth/callback' }],
  ['unstream-windows', { name: 'Unstream Windows', redirect: 'http://127.0.0.1:46251/oauth/callback' }],
  ['unstream-linux', { name: 'Unstream Linux', redirect: 'http://127.0.0.1:46252/oauth/callback' }],
]);
export const isNativeClient = id => nativeClients.has(id);
const clients = new Map(nativeClients);
clients.set(community, { name: 'Community', redirect: resource + '/account/return', audience: resource });
clients.set(developers, { name: 'DotTape Developers', redirect: portal + '/account/return', audience: portal });
clients.set(studio, { name: 'DotTape Studio', redirect: editor + '/account/return', audience: editor });
export function isRegisteredCallback(target) {
  return !target.hash && [...clients.values()].some(client => target.href.split('?')[0] === client.redirect);
}
const opaque = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const tokenPattern = /^dt_[A-Za-z0-9_-]{43}$/;
const fail = (status = 400) => new Response(null, { status });
const redirect = url => new Response(null, { status: 303, headers: { location: url } });
const cookies = (response, source) => {
  for (const value of source.headers.getSetCookie()) response.headers.append('set-cookie', value);
  return response;
};

// The registered issuer and profile share the existing verified account store.
// Only named operations below are exposed, never the plugin's administration API.
export function server(env) {
  const config = options(env);
  const provider = oauthProvider({
    loginPage: pages + 'login', consentPage: pages + 'consent',
    disableJwtPlugin: true, grantTypes: ['authorization_code'], allowDynamicClientRegistration: false,
    scopes: extendedScopes, resources: [...resources, portal, editor], enforcePerClientResources: true,
    prefix: { opaqueAccessToken: 'dt_' }, generateOpaqueAccessToken: opaque,
    storeTokens: 'hashed', accessTokenExpiresIn: 7 * 86400, codeExpiresIn: 600,
  });
  const instance = betterAuth({ ...config, baseURL: issuer, basePath: '/',
    trustedOrigins: [site, issuer], plugins: [...config.plugins, provider] });
  return { instance, provider };
}

function matches(values, expected) {
  return Array.isArray(values) && values.length === expected.length && expected.every(s => values.includes(s));
}

// Stored grants must contain lists of exact values, never substring matches.
export function coversGrant(grant, requiredScopes, requiredResources) {
  const covers = (values, required) => Array.isArray(values) &&
    values.every(value => typeof value === 'string' && value.length > 0) &&
    required.every(value => values.some(entry => entry === value));
  return covers(grant?.scopes, requiredScopes) && covers(grant?.resources, requiredResources);
}

function grantScopes(value) {
  const values = typeof value === 'string' ? value.split(' ') : [];
  return [scopes, extendedScopes].find(expected => matches(values, expected));
}

// Verify the actual token and the current consent on every private RPC call.
// Neither a later consent upgrade nor a different client's grant can elevate it.
async function activeGrant(env, token, requirePreferences) {
  if (typeof token !== 'string' || !tokenPattern.test(token)) return null;
  const { instance, provider } = server(env);
  const context = await instance.$context;
  const api = getOAuthProviderApi({ context }, provider.options);
  const proof = await api.requireActiveAccessToken(token).catch(() => null);
  const granted = grantScopes(proof?.scope);
  if (!proof?.active || proof.iss !== issuer || !isNativeClient(proof.client_id) || !granted ||
      !matches([proof.aud].flat(), granted === extendedScopes ? resources : [resource]) ||
      (requirePreferences && granted !== extendedScopes) || !proof.sub || !(proof.exp > Date.now() / 1000)) return null;
  const consent = await context.adapter.findOne({ model: 'oauthConsent', where: [
    { field: 'userId', value: proof.sub }, { field: 'clientId', value: proof.client_id },
  ] });
  if (!coversGrant(consent, granted, [resource]) ||
      (granted === extendedScopes && (!matches(consent.resources, resources) || !matches(consent.scopes, extendedScopes)))) return null;
  const member = await context.internalAdapter.findUserById(proof.sub);
  return member?.emailVerified ? { proof, member } : null;
}

export async function introspectPreferences(env, token) {
  const grant = await activeGrant(env, token, true);
  if (!grant) return null;
  const { proof } = grant;
  return { active: true, issuer, subject: proof.sub, audience: preferences,
    client_id: proof.client_id, scope: preferenceScope, expires_at: proof.exp };
}

export async function introspect(env, token) {
  const grant = await activeGrant(env, token, false);
  if (!grant) return null;
  const { proof, member } = grant;
  return { active: true, issuer: site, subject: member.id, email: member.email, alias: member.name || 'Listener',
    audience: resource, client_id: proof.client_id, scope: scopes.join(' '), expires_at: proof.exp };
}

// A web client keeps only the identifier of the exact access grant. Check the
// live grant and consent together so that reapproval cannot revive a revoked session.
async function webGrant(env, clientId, grantId) {
  if (typeof grantId !== 'string' || !grantId || grantId.length > 256) return null;
  return env.DB.prepare(`SELECT token.userId FROM oauthAccessToken AS token
    JOIN oauthConsent AS consent ON consent.clientId = token.clientId AND consent.userId = token.userId
    JOIN oauthClient AS client ON client.clientId = token.clientId AND client.disabled = 0
    JOIN oauthClientResource AS binding ON binding.clientId = token.clientId AND binding.resourceId = ?
    JOIN oauthResource AS audience ON audience.identifier = binding.resourceId AND audience.disabled = 0
    JOIN user ON user.id = token.userId AND user.emailVerified = 1
    WHERE token.id = ? AND token.clientId = ? AND token.revoked IS NULL
      AND julianday(token.expiresAt) > julianday('now')
      AND json(token.scopes) = '["profile"]' AND json(consent.scopes) = '["profile"]'
      AND json(token.resources) = json_array(binding.resourceId)
      AND json(consent.resources) = json_array(binding.resourceId) LIMIT 1`)
    .bind(clients.get(clientId).audience, grantId, clientId).first();
}

export async function communityActive(env, input) {
  const row = await webGrant(env, community, input?.grantId);
  return Boolean(row && row.userId === input?.subject);
}

// Keep each web app's identifier stable across grants without disclosing the account ID.
async function webSubject(audience, userId) {
  const bytes = new TextEncoder().encode(audience + '/' + userId);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return btoa(String.fromCharCode(...digest)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

async function developerAccount(env, input) {
  const row = await webGrant(env, developers, input?.grantId);
  return row && await webSubject(portal, row.userId) === input?.subject ? row.userId : null;
}

export async function studioActive(env, input) {
  const row = await webGrant(env, studio, input?.grantId);
  return Boolean(row && await webSubject(editor, row.userId) === input?.subject);
}

export async function developersActive(env, input) {
  return Boolean(await developerAccount(env, input));
}

// Only the portal's private, grant-bound RPC can resolve memberships. An
// organization remains stable within one client, the selection expires on leave.
export async function developersOrganizations(env, input) {
  const userId = await developerAccount(env, input);
  if (!userId || typeof input.clientId !== 'string' ||
      !/^[A-Za-z0-9_-]{1,128}$/.test(input.clientId) || clients.has(input.clientId)) return null;
  const { clientId, rosters = [] } = input;
  if (!Array.isArray(rosters) || rosters.length > 20) return null;
  const audience = portal + '/production/' + clientId;
  const { results } = await env.DB.prepare(`SELECT o.id, o.name, m.id AS membership, m.role,
      p.username, p.types, p.verification
    FROM member m JOIN account_organizations a USING(organizationId) JOIN organization o ON o.id=a.organizationId
    LEFT JOIN organization_profiles p ON p.organizationId=o.id AND p.published=1 AND ?=1
    WHERE m.userId=? ORDER BY o.name, o.id`).bind(Number(input.profiles === true), userId).all();
  const choices = await Promise.all(results.map(async row => ({
    id: await webSubject(audience + '/org', row.id), name: row.name, role: row.role,
    selection: await webSubject(audience + '/membership', row.membership),
    ...(row.username ? { publicProfile: {
      username: row.username, types: JSON.parse(row.types), verified: row.verification === 'verified',
    } } : {}),
  })));
  const requested = results.filter((_, i) => rosters.includes(choices[i].selection));
  if (!requested.length) return choices;
  // Check authorization again in the roster query. No cross-app IDs, account
  // aliases, addresses or invitation records cross the identity boundary.
  const members = await env.DB.prepare(`SELECT m.organizationId, m.id, m.role
    FROM member actor JOIN account_organizations a USING(organizationId)
    JOIN member m ON m.organizationId=a.organizationId
    WHERE actor.userId=? AND actor.role IN ('owner','admin')
      AND actor.id IN (SELECT value FROM json_each(?)) ORDER BY m.id`)
    .bind(userId, JSON.stringify(requested.map(row => row.membership))).all();
  for (const row of requested) {
    const org = choices[results.indexOf(row)];
    if (org.role === 'member') continue;
    org.members = await Promise.all(members.results.filter(m => m.organizationId === row.id)
      .map(async m => ({ id: await webSubject(audience + '/member/' + row.id, m.id), role: m.role })));
  }
  return choices;
}

// Resolve an exact confirmed handle privately. The portal never receives an account ID or email.
export async function developersTester(env, input) {
  const username = input?.username;
  if (typeof username !== 'string' || !/^[a-z][a-z0-9_]{2,23}$/.test(username) ||
      !await developerAccount(env, input)) return null;
  const account = await env.DB.prepare(`SELECT u.id FROM community_usernames n
    JOIN user u ON u.id=n.account_id AND u.emailVerified=1 WHERE n.username=?`).bind(username).first();
  return account ? webSubject(portal, account.id) : null;
}

export async function developersOwned(env, input) {
  const userId = await developerAccount(env, input);
  if (!userId) return [];
  // The issuer can be rolled out before the additive ownership migration.
  const schema = await env.DB.prepare(`SELECT count(*) AS tables FROM sqlite_master
    WHERE type='table' AND name IN ('organization','member','invitation')`).first();
  if (schema.tables !== 3) return [];
  const config = options(env);
  const { adapter } = await betterAuth({ ...config, plugins: [...config.plugins, organizationModels()] }).$context;
  const owned = await adapter.findMany({ model: 'member', select: ['organizationId'], where: [
    { field: 'userId', value: userId }, { field: 'role', value: 'owner' },
  ] });
  if (!owned.length) return [];
  const { results } = await env.DB.prepare(`WITH owned AS (
      SELECT * FROM organization WHERE id IN (SELECT value FROM json_each(?))
    )
    SELECT c.name, c.clientId, o.slug AS organization, c.disabled, json_extract(c.redirectUris, '$[0]') AS callback
    FROM owned o JOIN oauthClient c ON c.referenceId = o.id WHERE c.userId IS NULL
    UNION ALL
    SELECT 'Unstream Web', NULL, slug, 0, 'https://unstream.app/' FROM owned
    WHERE slug = 'unstream' AND json_extract(metadata, '$.web') = 'https://unstream.app/'
    ORDER BY organization, clientId NULLS LAST`).bind(JSON.stringify(owned.map(row => row.organizationId))).all();
  return results.filter(row => row.clientId === null || clients.has(row.clientId)).map(({ disabled, ...row }) => ({
    ...row, enabled: disabled === 0,
  }));
}

// Private service binding only. The client, callback and resource are fixed
// by the issuer. Neither the bearer token nor its digest leaves this Worker.
export const communityExchange = (env, input, ip) => webExchange(env, community, input, ip);
export const developersExchange = (env, input, ip) => webExchange(env, developers, input, ip);
export const studioExchange = (env, input, ip) => webExchange(env, studio, input, ip);

async function webExchange(env, clientId, input, ip) {
  const client = clients.get(clientId);
  const { code, verifier } = input ?? {};
  if (typeof code !== 'string' || !code || code.length > 1024 || typeof verifier !== 'string' ||
      !/^[A-Za-z0-9._~-]{43,128}$/.test(verifier) || Object.keys(input).some(k => k !== 'code' && k !== 'verifier')) return null;
  const { instance, provider } = server(env);
  const result = await instance.handler(new Request(issuer + '/oauth2/token', {
    method: 'POST', headers: { 'cf-connecting-ip': ip, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, grant_type: 'authorization_code', resource: client.audience,
      redirect_uri: client.redirect, code, code_verifier: verifier }),
  }));
  if (!result.ok) return null;
  const payload = await result.json();
  if (payload.scope !== 'profile' || !tokenPattern.test(payload.access_token ?? '')) return null;
  const context = await instance.$context;
  const api = getOAuthProviderApi({ context }, provider.options);
  const proof = await api.requireActiveAccessToken(payload.access_token).catch(() => null);
  if (!proof?.active || proof.iss !== issuer || proof.client_id !== clientId || !proof.sub ||
      proof.scope !== 'profile' || !matches([proof.aud].flat(), [client.audience]) || !(proof.exp > Date.now() / 1000)) return null;
  const hash = await api.hashToken(payload.access_token.slice(3), 'access_token');
  const access = await context.adapter.findOne({ model: 'oauthAccessToken', where: [{ field: 'token', value: hash }] });
  if (!access || (await webGrant(env, clientId, access.id))?.userId !== proof.sub) return null;
  if (clientId === studio) {
    const subject = await webSubject(editor, proof.sub);
    await env.DB.prepare('INSERT INTO studio_owners(subject,account) VALUES(?,?) ON CONFLICT(subject) DO NOTHING')
      .bind(subject, proof.sub).run();
    return { issuer, subject, grantId: access.id };
  }
  const member = await context.internalAdapter.findUserById(proof.sub);
  if (!member?.emailVerified) return null;
  const profile = { alias: member.name || 'Listener', grantId: access.id };
  if (clientId === developers) {
    return { ...profile, issuer, subject: await webSubject(portal, member.id) };
  }
  return { ...profile, issuer: site, subject: member.id, email: member.email };
}

export async function oauthExchange(env, action, fields, ip) {
  const invalid = { status: 400, body: { error: 'invalid_request' } };
  if (!isNativeClient(fields?.client_id)) return invalid;
  const body = { ...fields };
  const extended = body.resource === preferences;
  if (action === 'token') {
    if (body.grant_type !== 'authorization_code' || body.redirect_uri !== clients.get(body.client_id).redirect ||
        !body.code || !/^[A-Za-z0-9._~-]{43,128}$/.test(body.code_verifier ?? '') ||
        Object.keys(body).some(k => !['grant_type', 'client_id', 'redirect_uri', 'code', 'code_verifier', 'resource'].includes(k))) return invalid;
    if ('resource' in body && !extended) return invalid;
    body.resource = resource;
  } else if (action === 'revoke') {
    if (!body.token || Object.keys(body).some(k => !['client_id', 'token', 'token_type_hint'].includes(k))) return invalid;
    if (!tokenPattern.test(body.token)) return { status: 200, body: null };
    body.token_type_hint = 'access_token';
  } else return invalid;
  const { instance } = server(env);
  const form = new URLSearchParams(body);
  if (extended) form.append('resource', preferences);
  const result = await instance.handler(new Request(issuer + '/oauth2/' + action, {
    method: 'POST', headers: { 'cf-connecting-ip': ip, 'content-type': 'application/x-www-form-urlencoded' },
    body: form,
  }));
  const payload = await result.json().catch(() => null);
  // RFC 7009 treats revoking an already inactive credential as success.
  if (action === 'revoke' && result.status === 400 && !await introspect(env, body.token)) {
    return { status: 200, body: null };
  }
  if (!result.ok) return { status: result.status, body: { error: payload?.error ?? 'invalid_grant' } };
  if (action === 'revoke') return { status: 200, body: null };
  if (!tokenPattern.test(payload?.access_token ?? '')) return { status: 503, body: { error: 'server_error' } };
  // RFC 8707 permits narrowing a grant. This client contract instead requires
  // an exact pair, so discard any credential with a partial binding.
  if (grantScopes(payload.scope) !== (extended ? extendedScopes : scopes) ||
      !await activeGrant(env, payload.access_token, extended)) {
    await oauthExchange(env, 'revoke', { client_id: body.client_id, token: payload.access_token }, ip);
    return { status: 400, body: { error: 'invalid_grant' } };
  }
  const { access_token, token_type, expires_in, scope } = payload;
  return { status: 200, body: { access_token, token_type, expires_in, scope } };
}

const keys = ['client_id','redirect_uri','response_type','scope','code_challenge','code_challenge_method','state'];
function authorization(params) {
  if (keys.some(key => params.getAll(key).length !== 1)) return null;
  const query = Object.fromEntries(keys.map(key => [key, params.get(key)]));
  const client = clients.get(query.client_id);
  if (!client || client.redirect !== query.redirect_uri || query.response_type !== 'code' ||
      (client.audience ? query.scope !== 'profile' : !grantScopes(query.scope)) ||
      query.code_challenge_method !== 'S256' || !/^[A-Za-z0-9_-]{43}$/.test(query.code_challenge) ||
      !/^[A-Za-z0-9._~-]{22,128}$/.test(query.state)) return null;
  return query;
}

const cookie = (request, name) => request.headers.get('cookie')?.split(/;\s*/).find(k => k.startsWith(name + '='))?.slice(name.length + 1);
const nonceName = '__Host-dottape-approval';
const langName = '__Host-dottape-language';
const secureCookie = (key, value, ttl) => key + '=' + value + '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=' + ttl;
async function readForm(request) {
  if (request.headers.get('origin') !== site || !request.body ||
      request.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded') return null;
  let length = 0, text = '';
  const decoder = new TextDecoder();
  for await (const chunk of request.body) {
    if ((length += chunk.length) > 4096) return null;
    text += decoder.decode(chunk, { stream: true });
  }
  const fields = new URLSearchParams(text + decoder.decode());
  if (fields.size !== new Set(fields.keys()).size) return null;
  return Object.fromEntries(fields);
}

function approvedRedirect(url, query) {
  if (!url || !query) return fail();
  const next = new URL(url, site);
  if (next.origin === site && [pages + 'login', pages + 'consent'].includes(next.origin + next.pathname)) return redirect(next.href);
  if (next.href.split('?')[0] !== query.redirect_uri || next.searchParams.get('state') !== query.state ||
      next.searchParams.get('iss') !== issuer) return fail();
  if (next.searchParams.has('error')) next.searchParams.delete('error_description');
  return redirect(next.href);
}

async function clearGrant(instance, headers, clientId, account) {
  const grants = await instance.api.getOAuthConsents({ headers });
  const selected = grants.filter(c => c.clientId === clientId && c.userId === account.subject);
  if (!selected.length) return fail();
  for (const item of selected) await instance.api.deleteOAuthConsent({ headers, body: { id: item.id } });
  // Removing consent alone does not invalidate already issued credentials.
  const { adapter } = await instance.$context;
  for (const model of ['oauthAccessToken','oauthRefreshToken']) {
    await adapter.deleteMany({ model, where: [{ field: 'userId', value: account.subject }, { field: 'clientId', value: clientId }] });
  }
  return redirect(pages + 'profile');
}

async function dispatch(request, env, nonce, hosted) {
  const url = new URL(request.url);
  const route = url.pathname.slice('/api/community/oauth/'.length);
  if (url.origin !== site || !['authorize','profile','login','consent'].includes(route) || url.search.length > 4096) return fail();
  if (!['GET','POST'].includes(request.method)) return fail(405);
  // Better Auth appends provider errors to the fixed return URL. Never reflect
  // their text or send it on to the mobile callback.
  const interrupted = ['authorize', 'profile'].includes(route) && url.searchParams.has('error');
  if (interrupted) {
    url.searchParams.delete('error');
    url.searchParams.delete('error_description');
  }
  const query = route === 'profile' ? null : authorization(url.searchParams);
  if (route === 'profile' ? url.search : !query) return fail();
  const { instance } = server(env);
  const headers = new Headers({ accept: 'application/json', cookie: request.headers.get('cookie') ?? '',
    'cf-connecting-ip': request.headers.get('cf-connecting-ip') ?? '' });
  if (route === 'authorize') {
    if ((!interrupted && request.method !== 'GET') || [...url.searchParams.keys()].some(k => !keys.includes(k) && k !== 'screen_hint') ||
        (url.searchParams.has('screen_hint') && (url.searchParams.get('screen_hint') !== 'signup' || url.searchParams.getAll('screen_hint').length !== 1))) return fail();
    if (!interrupted) {
      const audience = clients.get(query.client_id).audience ?? (grantScopes(query.scope) === extendedScopes ? resources : resource);
      const result = await instance.api.oauth2Authorize({ query: { ...query, resource: audience, prompt: 'consent' }, headers, asResponse: true });
      const target = result.headers.get('location') ?? (await result.json()).url;
      const response = approvedRedirect(target, query);
      if (url.searchParams.get('screen_hint') === 'signup' && response.headers.get('location')?.startsWith(pages + 'login?')) {
        response.headers.append('set-cookie', secureCookie('__Host-dottape-signup', '1', 600));
      }
      return cookies(response, result);
    }
  }
  const resume = query ? pages + 'authorize?' + new URLSearchParams(query) : pages + 'profile';
  const identity = await verifiedIdentity(request, env);
  const form = request.method === 'POST' ? await readForm(request) : null;
  if (request.method === 'POST' && (!form?.csrf || form.csrf !== cookie(request, nonceName) || !/^[\w-]{43}$/.test(form.csrf))) return fail(403);
  const action = form?.action;
  const preferred = action === 'language' ? form.lang : cookie(request, langName);
  const lang = Object.hasOwn(languages, preferred) ? preferred : preferredLanguage(request.headers.get('accept-language'));
  const csrf = opaque();
  const modes = await providers(env);
  const page = (screen, extra = {}) => {
    const html = render({ screen, lang, nonce, blueprint: env.AUTH_BLUEPRINT, csrf, client: clients.get(query?.client_id)?.name,
      error: interrupted && !action ? 'interrupted' : undefined, providers: modes, signup: cookie(request, '__Host-dottape-signup') === '1', ...extra });
    const response = new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'content-language': lang } });
    response.headers.append('set-cookie', secureCookie(nonceName, csrf, 600));
    if (action === 'language') response.headers.append('set-cookie', secureCookie(langName, lang, 86400 * 30));
    return response;
  };
  if (action === 'logout' && identity) {
    const cleared = await auth('logout', request, env, {});
    return cleared.ok ? cookies(redirect(resume), cleared) : fail(503);
  }
  const social = /^(login|signup|link)-(google|apple)$/.exec(action ?? '');
  if (social) {
    const [, intent, provider] = social;
    if (!modes.includes(provider) || (intent === 'link' ? !identity || route !== 'profile' : !!identity || route === 'consent')) return fail(403);
    const result = await auth((intent === 'link' ? 'link-' : '') + provider, request, env, {}, '0006', null, { resume, intent, apiCallback: hosted && env[provider.toUpperCase() + '_API_CALLBACK'] !== 'false' });
    if (!result.ok) return result.status === 401 ? cookies(redirect(resume), await auth('logout', request, env, {})) : fail(result.status);
    const target = new URL((await result.json()).url);
    if (target.origin !== (provider === 'google' ? 'https://accounts.google.com' : 'https://appleid.apple.com')) return fail(503);
    return cookies(redirect(target.href), result);
  }
  if (!identity) {
    if (route === 'consent') return redirect(resume);
    if (!action || action === 'language') return page('login');
    const { alias, code } = form;
    if (!['send','existing','change','verify','register'].includes(action) || (action === 'register' && !alias)) return fail();
    const email = loginEmail(form.email);
    if (!email) return page('login', { error: 'invalid' });
    // Show the same form regardless of whether a code or an account exists.
    if (action === 'existing') return page('otp', { email });
    if (action === 'change') return page('login', { email });
    const result = await auth(action === 'send' ? 'code' : 'verify', request, env, {
      email, code, alias: action === 'register' ? alias : undefined,
    }, undefined, undefined, { resume });
    if (result.status === 429) {
      if (action !== 'send') return page('otp', { email, error: 'wait' });
      const { error } = await result.json();
      return page('otp', { email, error: error === 'code_pending' ? undefined : 'sendBlocked' });
    }
    if (result.status >= 500) return page(action === 'send' ? 'login' : 'otp', { email, error: 'error' });
    if (action === 'send') return result.ok ? page('otp', { email }) : page('login', { error: 'invalid' });
    const body = await result.json();
    if (body.needsAlias || body.error === 'invalid_alias') {
      if (!/^\d{6}$/.test(code)) return fail();
      return page('alias', { email, code, error: body.needsAlias ? undefined : 'hint' });
    }
    if (!result.ok) return page('otp', { email, error: 'wrong' });
    const response = cookies(redirect(resume), result);
    response.headers.append('set-cookie', secureCookie('__Host-dottape-signup', '', 0));
    return response;
  }
  if (route === 'login' || route === 'authorize') return redirect(resume);
  const member = await profile(env, identity.subject);
  const account = { ...identity, username: member.username, email: (await env.DB.prepare('SELECT email FROM user WHERE id = ?').bind(identity.subject).first()).email };
  if (route === 'profile') {
    if (action === 'revoke' && clients.has(form.client_id)) return clearGrant(instance, headers, form.client_id, identity);
    if (action && action !== 'language') return fail();
    const consents = await instance.api.getOAuthConsents({ headers });
    const grants = [...new Set(consents.map(c => c.clientId))].filter(id => clients.has(id)).map(clientId => ({ clientId, name: clients.get(clientId).name }));
    return page('profile', { account, grants, linked: member.linkedProviders });
  }
  if (!action || action === 'language') return page('consent', { account, community: query.client_id === community, developers: query.client_id === developers,
    studio: query.client_id === studio, preferences: grantScopes(query.scope) === extendedScopes });
  if (!['allow', 'deny'].includes(action)) return fail();
  headers.set('origin', site);
  const result = await instance.api.oauth2Consent({ body: { accept: action === 'allow', oauth_query: url.search.slice(1) }, headers, asResponse: true });
  const target = result.headers.get('location') ?? (await result.json()).url;
  const approved = approvedRedirect(target, query);
  // A later upgrade must never reactivate tokens whose consent was narrowed.
  if (action === 'allow' && grantScopes(query.scope) === scopes && approved.status === 303 &&
      new URL(approved.headers.get('location')).searchParams.has('code')) {
    await env.DB.prepare(`DELETE FROM oauthAccessToken WHERE userId = ? AND clientId = ?
      AND EXISTS (SELECT 1 FROM json_each(oauthAccessToken.scopes) WHERE value = ?)`)
      .bind(identity.subject, query.client_id, preferenceScope).run();
  }
  approved.headers.append('set-cookie', secureCookie(nonceName, '', 0));
  return approved;
}

export async function oauthPage(request, env, { hosted = false } = {}) {
  const nonce = opaque();
  const response = await dispatch(request, env, nonce, hosted);
  response.headers.set('Referrer-Policy', 'same-origin');
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Content-Security-Policy', `default-src 'none'; script-src 'nonce-${nonce}'; connect-src 'self'; img-src 'self' https://auth.dottape.dev/brands/; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'`);
  return response;
}
