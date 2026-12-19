import { betterAuth } from 'better-auth';
import { getOAuthProviderApi, oauthProvider } from '@better-auth/oauth-provider';
import { auth, options, verifiedIdentity } from './auth.mjs';
import { preferredLanguage, languages } from './locale.mjs';
import { providers, profile } from './mobile.mjs';
import { render } from './oauth-view.mjs';

const issuer = 'https://auth.dottape.dev';
const site = 'https://dottape.dev';
const pages = site + '/api/community/oauth/';
const resource = 'https://community.dottape.dev';
const scopes = ['profile', 'community:read', 'community:write'];
const clients = new Map(['ios', 'android'].map(os => ['unstream-' + os, {
  name: os === 'ios' ? 'Unstream iOS' : 'Unstream Android',
  redirect: 'app.unstream.player.' + os + '://oauth/callback',
}]));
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
function server(env) {
  const config = options(env);
  const provider = oauthProvider({
    loginPage: pages + 'login', consentPage: pages + 'consent',
    disableJwtPlugin: true, grantTypes: ['authorization_code'], allowDynamicClientRegistration: false,
    scopes, resources: [resource], enforcePerClientResources: true,
    prefix: { opaqueAccessToken: 'dt_' }, generateOpaqueAccessToken: opaque,
    storeTokens: 'hashed', accessTokenExpiresIn: 7 * 86400, codeExpiresIn: 600,
  });
  const instance = betterAuth({ ...config, baseURL: issuer, basePath: '/',
    trustedOrigins: [site, issuer], plugins: [...config.plugins, provider] });
  return { instance, provider };
}

function validScopes(value) {
  return typeof value === 'string' && value.split(' ').length === scopes.length && scopes.every(s => value.split(' ').includes(s));
}

// This RPC is private to the Community resource server. No profile session or
// provider credential crosses this boundary. Check the live grant on each call.
export async function introspect(env, token) {
  if (typeof token !== 'string' || !tokenPattern.test(token)) return null;
  const { instance, provider } = server(env);
  const context = await instance.$context;
  const api = getOAuthProviderApi({ context }, provider.options);
  const proof = await api.requireActiveAccessToken(token).catch(() => null);
  if (!proof?.active || proof.iss !== issuer || !clients.has(proof.client_id) || !validScopes(proof.scope) ||
      ![proof.aud].flat().includes(resource) || !proof.sub || !(proof.exp > Date.now() / 1000)) return null;
  const consent = await context.adapter.findOne({ model: 'oauthConsent', where: [
    { field: 'userId', value: proof.sub }, { field: 'clientId', value: proof.client_id },
  ] });
  if (!consent || !scopes.every(s => consent.scopes.includes(s)) || !consent.resources?.includes(resource)) return null;
  const member = await context.internalAdapter.findUserById(proof.sub);
  if (!member?.emailVerified) return null;
  return { active: true, issuer: site, subject: member.id, email: member.email, alias: member.name || 'Listener',
    audience: resource, client_id: proof.client_id, scope: scopes.join(' '), expires_at: proof.exp };
}

export async function oauthExchange(env, action, fields, ip) {
  const invalid = { status: 400, body: { error: 'invalid_request' } };
  if (!clients.has(fields?.client_id)) return invalid;
  const body = { ...fields };
  if (action === 'token') {
    if (body.grant_type !== 'authorization_code' || body.redirect_uri !== clients.get(body.client_id).redirect ||
        !body.code || !/^[A-Za-z0-9._~-]{43,128}$/.test(body.code_verifier ?? '') ||
        Object.keys(body).some(k => !['grant_type', 'client_id', 'redirect_uri', 'code', 'code_verifier'].includes(k))) return invalid;
    body.resource = resource;
  } else if (action === 'revoke') {
    if (!body.token || Object.keys(body).some(k => !['client_id', 'token', 'token_type_hint'].includes(k))) return invalid;
    if (!tokenPattern.test(body.token)) return { status: 200, body: null };
    body.token_type_hint = 'access_token';
  } else return invalid;
  const { instance } = server(env);
  const result = await instance.handler(new Request(issuer + '/oauth2/' + action, {
    method: 'POST', headers: { 'cf-connecting-ip': ip, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body),
  }));
  const payload = await result.json().catch(() => null);
  // RFC 7009 treats revoking an already inactive credential as success.
  if (action === 'revoke' && result.status === 400 && !await introspect(env, body.token)) {
    return { status: 200, body: null };
  }
  if (!result.ok) return { status: result.status, body: { error: payload?.error ?? 'invalid_grant' } };
  if (action === 'revoke') return { status: 200, body: null };
  if (!tokenPattern.test(payload?.access_token ?? '') || !validScopes(payload.scope)) return { status: 503, body: { error: 'server_error' } };
  const { access_token, token_type, expires_in, scope } = payload;
  return { status: 200, body: { access_token, token_type, expires_in, scope } };
}

const keys = ['client_id','redirect_uri','response_type','scope','code_challenge','code_challenge_method','state'];
function authorization(params) {
  if (keys.some(key => params.getAll(key).length !== 1)) return null;
  const query = Object.fromEntries(keys.map(key => [key, params.get(key)]));
  const client = clients.get(query.client_id);
  if (!client || client.redirect !== query.redirect_uri || query.response_type !== 'code' || !validScopes(query.scope) ||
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

async function dispatch(request, env) {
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
      const result = await instance.api.oauth2Authorize({ query: { ...query, resource, prompt: 'consent' }, headers, asResponse: true });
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
    const html = render({ screen, lang, blueprint: env.AUTH_BLUEPRINT, csrf, client: clients.get(query?.client_id)?.name,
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
    const result = await auth((intent === 'link' ? 'link-' : '') + provider, request, env, {}, '0006', null, { resume, intent });
    if (!result.ok) return result.status === 401 ? cookies(redirect(resume), await auth('logout', request, env, {})) : fail(result.status);
    const target = new URL((await result.json()).url);
    if (target.origin !== (provider === 'google' ? 'https://accounts.google.com' : 'https://appleid.apple.com')) return fail(503);
    return cookies(redirect(target.href), result);
  }
  if (!identity) {
    if (route === 'consent') return redirect(resume);
    if (!action || action === 'language') return page('login');
    const { email, alias, code } = form;
    if (!['send','verify','register'].includes(action) || !email || (action === 'register' && !alias)) return fail();
    const result = await auth(action === 'send' ? 'code' : 'verify', request, env, {
      email, code, alias: action === 'register' ? alias : undefined,
    });
    if (result.status === 429) return page('login', { error: 'wait' });
    if (result.status >= 500) return page('login', { error: 'error' });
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
  if (!action || action === 'language') return page('consent', { account });
  if (!['allow', 'deny'].includes(action)) return fail();
  headers.set('origin', site);
  const result = await instance.api.oauth2Consent({ body: { accept: action === 'allow', oauth_query: url.search.slice(1) }, headers, asResponse: true });
  const target = result.headers.get('location') ?? (await result.json()).url;
  const approved = approvedRedirect(target, query);
  approved.headers.append('set-cookie', secureCookie(nonceName, '', 0));
  return approved;
}

export async function oauthPage(request, env) {
  const response = await dispatch(request, env);
  response.headers.set('Referrer-Policy', 'same-origin');
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'");
  return response;
}
