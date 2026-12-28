import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oauthGateway } from './oauth.mjs';

const origin = 'https://auth.dottape.dev';
const handle = (path, init = {}, env = {}) => oauthGateway(new Request(origin + path, init), env);
const post = body => ({ method: 'POST', body: new URLSearchParams(body) });
test('OAuth public surface forwards only owned browser pages to the private binding', async () => {
  const env = { ISSUER: { identityPage: request => new Response(request.url) } };
  for (const path of ['/profile', '/oauth/authorize?state=hello', '/consent', '/sign-in']) {
    assert.equal(await (await handle(path, {}, env)).text(), origin + path);
  }
  const account = 'https://account.dottape.dev/';
  assert.equal(await (await oauthGateway(new Request(account), env)).text(), account);
  const organizations = account + 'organizations';
  assert.equal(await (await oauthGateway(new Request(organizations), env)).text(), organizations);
  assert.equal(await handle('/organizations'), null);
  const limited = { ...env, OAUTH_LIMIT: { limit: () => ({ success: false }) } };
  assert.equal((await oauthGateway(new Request(organizations, post('')), limited)).status, 429);
  assert.equal((await oauthGateway(new Request(account + 'oauth/token'), env)).status, 404);
  assert.equal((await handle('/profile-ticket', post(''), { OAUTH_LIMIT: { limit: () => ({ success: false }) } })).status, 429);
  assert.equal((await handle('/profile?redirect=https://example.com')).status, 400);
  assert.equal((await handle('/oauth/authorize', post('foo=bar'))).status, 405);
  for (const path of ['/oauth/introspect','/oauth/register','/oauth2/authorize','/login']) assert.equal(await handle(path), null);
  const metadata = await (await handle('/.well-known/oauth-authorization-server')).json();
  assert.equal(metadata.issuer, origin);
  assert.deepEqual(metadata.scopes_supported, ['profile', 'alias', 'organizations:read', 'memberships:read',
    'members:read', 'organization-profiles:read', 'community:read', 'community:write', 'unstream:preferences']);
  assert.deepEqual(metadata.code_challenge_methods_supported, ['S256']);
});
test('native form exchange is limited and never forwards cookies or client credentials', async () => {
  const calls = [];
  const env = { OAUTH_LIMIT: { limit: async () => ({ success: true }) },
    ISSUER: { oauthExchange: async (...args) => { calls.push(args); return { status: 200, body: null }; } } };
  for (const init of [post('a=1&a=2'),post('a=' + '0'.repeat(4096)),post(''),{method:'POST',body:'{}'},
    {...post('a=b'),headers:{authorization:'Bearer private'}}]) {
    assert.equal((await handle('/oauth/token', init, env)).status, 400);
  }
  assert.equal((await handle('/oauth/token?code=value', post('a=b'), env)).status,400);
  assert.equal((await handle('/oauth/token', post('a=b'), { OAUTH_LIMIT: {limit: async () => ({success:false})} })).status,429);
  assert.equal((await handle('/oauth/revoke', {...post('client_id=mobile&token=value'),
    headers: {cookie:'private', 'cf-connecting-ip':'192.0.2.1'}},env)).status,200);
  assert.deepEqual(calls, [['revoke',{client_id:'mobile',token:'value'},'192.0.2.1']]);
});

test('first-party registrations always use the original issuer with app routing enabled', async () => {
  const env = {
    OAUTH_LIMIT: { limit: async () => ({success:true}) },
    ISSUER: { identityPage: () => new Response('account'), oauthExchange: () => ({ status:200,body:{account:true} }) },
    APP_AUTH: { fetch: () => new Response('app') },
  };
  for (const client_id of ['community-web','developers-web','studio-web','unstream-ios','unstream-android','unstream-windows','unstream-macos','unstream-linux']) {
    assert.equal(await (await handle('/oauth/authorize?client_id=' + client_id,{},env)).text(), 'account');
    assert.deepEqual(await (await handle('/oauth/token',post({client_id}),env)).json(), {account:true});
  }
});
