import { getOAuthProviderApi } from '@better-auth/oauth-provider';
import { verifiedIdentity } from './auth.mjs';
import { preferredLanguage } from './locale.mjs';
import { introspect, server } from './oauth.mjs';
import { render } from './oauth-view.mjs';

const account = 'https://account.dottape.dev';
const login = 'https://auth.dottape.dev/account';
const headers = {
  'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex, nofollow, noarchive', 'x-content-type-options': 'nosniff',
  'content-security-policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};
const fail = status => new Response(null, { status, headers });
const redirect = location => new Response(null, { status: 303, headers: { ...headers, location } });
const encode = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const identifier = async ticket => 'profile-ticket:' + encode(new Uint8Array(
  await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ticket))
));

async function client(request) {
  if (!request.body || request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return null;
  let length = 0, text = '';
  const decoder = new TextDecoder();
  for await (const chunk of request.body) {
    if ((length += chunk.length) > 512) return null;
    text += decoder.decode(chunk, { stream:true });
  }
  const body = JSON.parse(text + decoder.decode());
  return body && Object.keys(body).length === 1 ? body.client_id : null;
}

export async function issueTicket(request, env) {
  if (request.url !== 'https://auth.dottape.dev/profile-ticket' || request.method !== 'POST') return fail(405);
  const token = /^Bearer (dt_[\w-]{43})$/.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!token) return fail(401);
  const clientId = await client(request).catch(() => null);
  if (!['unstream-ios', 'unstream-android'].includes(clientId)) return fail(400);
  const grant = await introspect(env, token);
  if (!grant || grant.client_id !== clientId) return fail(401);

  const { instance, provider } = server(env);
  const context = await instance.$context;
  const api = getOAuthProviderApi({ context }, provider.options);
  // Better Auth strips the public opaque-token prefix before storing the digest.
  const hash = await api.hashToken(token.slice(3), 'access_token');
  const access = await context.adapter.findOne({ model:'oauthAccessToken', where:[{ field:'token', value:hash }] });
  if (!access || access.revoked || access.userId !== grant.subject || access.clientId !== clientId) return fail(401);
  const ticket = encode(crypto.getRandomValues(new Uint8Array(32)));
  const created = await context.internalAdapter.createVerificationValue({
    identifier: await identifier(ticket),
    value: JSON.stringify({ id: access.id, user: grant.subject, clientId, session: access.sessionId }),
    expiresAt: new Date(Math.min(Date.now() + 60_000, grant.expires_at * 1000)),
  });
  return created ? Response.json({ ticket }, { headers }) : fail(503);
}

// Recheck the exact grant that minted this ticket. A new token for the same
// account cannot revive a ticket after the original grant was revoked.
async function currentMember(context, { id, user, clientId, session }) {
  const find = (model, fields) => context.adapter.findOne({ model,
    where: Object.entries(fields).map(([field, value]) => ({ field, value })) });
  const access = await find('oauthAccessToken', { id, userId:user, clientId });
  if (!access || access.revoked || !(access.expiresAt > new Date()) || access.sessionId !== session ||
      !access.scopes.includes('profile') || !access.resources?.includes('https://community.dottape.dev')) return null;
  const [consent, app, member, source] = await Promise.all([
    find('oauthConsent', { userId:user, clientId }), find('oauthClient', { clientId }),
    context.internalAdapter.findUserById(user), session ? find('session', { id:session, userId:user }) : null,
  ]);
  if (!app || app.disabled || !member?.emailVerified || (session && !(source?.expiresAt > new Date())) ||
      !consent || !access.scopes.every(scope => consent.scopes.includes(scope)) ||
      !access.resources.every(resource => consent.resources?.includes(resource))) return null;
  return member;
}

export async function redeemTicket(request, env, ticket) {
  if (request.method !== 'POST' || request.url !== account + '/' || request.headers.get('origin') !== account) return fail(403);
  if (typeof ticket !== 'string' || !/^[\w-]{43}$/.test(ticket)) return redirect(login);
  const context = await server(env).instance.$context;
  const record = await context.internalAdapter.consumeVerificationValue(await identifier(ticket));
  if (!record || !(record.expiresAt > new Date())) return redirect(login);
  const member = await currentMember(context, JSON.parse(record.value));
  if (!member) return redirect(login);
  const identity = await verifiedIdentity(request, env);
  if (identity?.subject === member.id) return redirect(account + '/');
  const claim = await env.DB.prepare('SELECT username FROM community_usernames WHERE account_id=?').bind(member.id).first();
  const lang = preferredLanguage(request.headers.get('accept-language'));
  const html = render({ screen:'limited', lang, blueprint:env.AUTH_BLUEPRINT,
    account:{ alias:member.name, username:claim?.username, differentSession:Boolean(identity) } });
  return new Response(html, { headers:{ ...headers, 'content-type':'text/html; charset=utf-8', 'content-language':lang } });
}
