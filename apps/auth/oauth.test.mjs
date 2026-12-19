import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oauthGateway } from './oauth.mjs';

const origin = 'https://auth.dottape.dev';
const handle = (path, init = {}, env = {}) => oauthGateway(new Request(origin + path, init), env);
const post = body => ({ method: 'POST', body: new URLSearchParams(body) });
test('OAuth public surface only redirects to owned pages', async () => {
  for (const [path, destination] of [['/profile','profile'], ['/oauth/authorize?state=hello','authorize?state=hello']]) {
    const response = await handle(path);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('location'), 'https://dottape.dev/api/community/oauth/' + destination);
    assert.match(response.headers.get('cache-control'), /no-store/);
  }
  assert.equal((await handle('/profile?redirect=https://example.com')).status, 400);
  assert.equal((await handle('/oauth/authorize', post('foo=bar'))).status, 405);
  for (const path of ['/oauth/introspect','/oauth/register','/oauth2/authorize','/login']) assert.equal(await handle(path), null);
  const metadata = await (await handle('/.well-known/oauth-authorization-server')).json();
  assert.equal(metadata.issuer, origin);
  assert.deepEqual(metadata.scopes_supported, ['profile', 'community:read', 'community:write', 'unstream:preferences']);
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
