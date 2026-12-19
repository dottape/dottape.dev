import test from 'node:test';
import assert from 'node:assert/strict';
import { communityDB } from './helpers/community-db.mjs';
import { auth } from '../apps/docs/community/auth.mjs';
import { providerRelay, providerReturn, rememberProvider } from '../apps/docs/community/provider-return.mjs';

const apex = 'https://dottape.dev';
const host = 'https://auth.dottape.dev';
const account = 'https://account.dottape.dev';
const resume = apex + '/api/community/oauth/profile';
const ip = '192.0.2.1';

async function fixture(t, provider = 'google') {
  const { db, DB } = communityDB(t);
  const env = {
    DB, BETTER_AUTH_SECRET: crypto.randomUUID(),
    COMMUNITY_GOOGLE_LOGIN: 'true', GOOGLE_CLIENT_ID: 'web', GOOGLE_CLIENT_SECRET: crypto.randomUUID(),
    COMMUNITY_APPLE_LOGIN: 'true', APPLE_CLIENT_ID: 'apple', APPLE_CLIENT_SECRET: crypto.randomUUID(),
  };
  const request = new Request(resume, { method: 'POST', headers: { origin: apex, 'cf-connecting-ip': ip } });
  const result = await auth(provider, request, env, {}, '0006', null, { resume, intent: 'login' });
  assert.equal(result.status, 200);
  const target = new URL((await result.json()).url);
  const callback = target.searchParams.get('redirect_uri');
  const state = target.searchParams.get('state');
  const cookie = result.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
  return { env, db, state, target, callback, headers: { cookie, 'cf-connecting-ip': ip } };
}

test('issuer host markers route only the expected Google callback and are consumed once', async t => {
  const { env, db, state, target, callback, headers } = await fixture(t);
  const request = new Request(callback + '?state=' + state + '&error=access_denied&next=https://other.invalid');
  assert.equal(await providerRelay(request, env), null);
  assert.equal(await rememberProvider(env, target, 'https://other.invalid'), false);
  assert.equal(await rememberProvider(env, target, account), true);
  const marker = db.prepare("SELECT * FROM verification WHERE identifier LIKE 'provider-return:%'").get();
  assert.ok(!JSON.stringify(marker).includes(state));
  assert.equal(await providerRelay(new Request(request.url.replace('/google?', '/apple?')), env), null);
  const relay = await providerRelay(request, env);
  assert.equal(relay.status, 303);
  assert.equal(relay.headers.get('referrer-policy'), 'no-referrer');
  assert.match(relay.headers.get('cache-control'), /no-store/);
  const url = relay.headers.get('location');
  assert.equal(url, account + '/return/google?state=' + state + '&error=access_denied');
  for (const invalid of [
    new Request(url), new Request(url.replace(account, host), { headers }), new Request(url, { method: 'POST', headers }),
    new Request(url + '&state=' + state, { headers }), new Request(url.replace('google', 'apple'), { headers }),
  ]) assert.equal((await providerReturn(invalid, env)).status, 400);
  const returned = await providerReturn(new Request(url, { headers }), env);
  assert.equal(returned.headers.get('location'), resume + '?error=access_denied');
  assert.equal((await providerReturn(new Request(url, { headers }), env)).status, 400);
});

test('Apple form_post preserves unmarked callbacks and never relays user data or ID tokens', async t => {
  const { env, state, target, callback, headers } = await fixture(t, 'apple');
  const post = (origin = 'https://appleid.apple.com') => new Request(callback, {
    method: 'POST', headers: { origin }, body: new URLSearchParams({ state, error: 'access_denied',
      user: 'private', id_token: 'secret', error_description: 'sensitive' }),
  });
  const legacy = post();
  assert.equal(await providerRelay(legacy, env), null);
  assert.equal((await legacy.formData()).get('state'), state);
  assert.equal(await rememberProvider(env, target, host), true);
  assert.equal(await providerRelay(post('https://unrelated.invalid'), env), null);
  const relay = await providerRelay(post(), env);
  assert.equal(relay.status, 303);
  const url = relay.headers.get('location');
  assert.equal(url, host + '/return/apple?state=' + state + '&error=access_denied');
  const result = await providerReturn(new Request(url, { headers }), env);
  assert.equal(result.headers.get('location'), resume + '?error=access_denied');
});

test('expired, ambiguous and unrelated callbacks cannot select a return destination', async t => {
  const { env, db, state, target, callback, headers } = await fixture(t);
  await rememberProvider(env, target, host);
  const request = new Request(callback + '?state=' + state + '&code=example');
  const url = (await providerRelay(request, env)).headers.get('location');
  assert.equal(await providerRelay(new Request(request.url.replace(apex, host)), env), null);
  assert.equal((await providerRelay(new Request(request.url + '&code=duplicate'), env)).status, 400);
  assert.equal(await providerReturn(new Request(url.replace(host, apex), { headers }), env), null);
  db.exec("UPDATE verification SET expiresAt = '2000-01-01T00:00:00.000Z' WHERE identifier LIKE 'provider-return:%'");
  assert.equal((await providerRelay(request, env)).status, 400);
  assert.equal((await providerReturn(new Request(url, { headers }), env)).status, 400);
});
