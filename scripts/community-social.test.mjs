import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { communityDB } from './helpers/community-db.mjs';
import { options } from '../apps/docs/community/auth.mjs';
import worker from '../apps/docs/worker.mjs';

const origin = 'https://dottape.dev';
const google = 'https://accounts.google.com';
const apple = 'https://appleid.apple.com';
const email = 'reader@example.test';
function fixture(t) {
  const { db, DB } = communityDB(t);
  let code;
  const env = {
    DB, BETTER_AUTH_SECRET: crypto.randomUUID(), COMMUNITY_PILOT_RFC: '0006',
    LOGIN_MAIL: { async sendLoginCode(_, otp) { code = otp; return true; } },
    GOOGLE_CLIENT_ID: 'web-google', GOOGLE_CLIENT_SECRET: crypto.randomUUID(),
    APPLE_CLIENT_ID: 'web-apple', APPLE_CLIENT_SECRET: crypto.randomUUID(),
  };
  const cookies = new Map();
  async function send(path, data, source = origin) {
    const form = data instanceof URLSearchParams;
    const response = await worker.fetch(new Request(origin + '/api/community/' + path, {
      method: data ? 'POST' : 'GET', body: form ? data : JSON.stringify(data),
      headers: { origin: source, 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json',
        'cf-connecting-ip': '192.0.2.1', cookie: [...cookies].map(([key, value]) => key + '=' + value).join('; ') },
    }), env);
    for (const header of response.headers.getSetCookie()) {
      const [name, value] = header.split(';')[0].split('=');
      cookies.set(name, value);
    }
    return response;
  }
  async function login() {
    assert.equal((await send('code', { email })).status, 200);
    assert.equal((await send('verify', { email, alias: 'Local reader', code })).status, 200);
  }
  return { db, env, send, login };
}

for (const [provider, issuer] of [['google', google], ['apple', apple]]) {
  test(provider + ' requires explicit configuration and a fresh verified account for linking', async t => {
    const { env, send, db, login } = fixture(t);
    const link = 'link-' + provider;
    const key = provider.toUpperCase();
    assert.equal((await send(provider, {})).status, 503);
    assert.equal((await send('auth/callback/' + provider + '?code=no')).status, 405);
    env['COMMUNITY_' + key + '_LOGIN'] = 'true';
    const config = options(env);
    assert.equal(config.socialProviders[provider].disableSignUp, true);
    assert.equal(config.account.accountLinking.disableImplicitLinking, true);
    assert.deepEqual(config.trustedOrigins, [origin]);
    assert.equal((await send(link, {})).status, 401);
    assert.equal((await send(provider, {}, 'https://other.example')).status, 403);
    await login();
    const start = await send(link, { provider: 'github', callbackURL: 'https://other.example', lang: 'it' });
    assert.equal(start.status, 200);
    const url = new URL((await start.json()).url);
    assert.equal(url.origin, issuer);
    assert.equal(url.searchParams.get('redirect_uri'), origin + '/api/community/auth/callback/' + provider);
    assert.ok(url.searchParams.get('state'));
    assert.doesNotMatch(url.href, /other\.example/);
    db.exec('UPDATE user SET emailVerified = 0');
    assert.equal((await send(link, {})).status, 401);
    db.exec('UPDATE user SET emailVerified = 1; UPDATE session SET createdAt = createdAt - 601000');
    assert.equal((await send(link, {})).status, 401);
    delete env[key + '_CLIENT_SECRET'];
    assert.equal((await send(provider, {})).status, 503);
  });
}

test('only the Apple return accepts the Apple form POST, and state is still required', async t => {
  const { env, send } = fixture(t);
  env.COMMUNITY_APPLE_LOGIN = 'true';
  const form = new URLSearchParams({ code: 'fake', state: 'invalid' });
  assert.equal((await send('auth/callback/apple', form, 'https://other.example')).status, 403);
  assert.equal((await send('auth/callback/apple?state=x', form, apple)).status, 403);
  assert.equal((await send('link-apple', {}, apple)).status, 403);
  const post = await send('auth/callback/apple', form, apple);
  assert.equal(post.status, 302);
  assert.equal(post.headers.get('location'), origin + '/api/community/auth/callback/apple?' + form);
  const callback = await send('auth/callback/apple?' + form);
  assert.doesNotMatch(callback.headers.get('set-cookie') || '', /session_token/);
});

test('Google refuses unlinked identities even for matching email, then links and signs in by subject', async t => {
  const { db, env, send, login } = fixture(t);
  env.COMMUNITY_GOOGLE_LOGIN = 'true';
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const kid = crypto.randomUUID();
  const encoded = obj => Buffer.from(JSON.stringify(obj)).toString('base64url');
  let nonce;
  t.mock.method(globalThis, 'fetch', async url => {
    if (String(url) === 'https://www.googleapis.com/oauth2/v3/certs') {
      return Response.json({ keys: [{ ...publicKey.export({ format: 'jwk' }), alg: 'RS256', kid }] });
    }
    assert.equal(String(url), 'https://oauth2.googleapis.com/token');
    const iat = Math.floor(Date.now()/1000);
    const input = encoded({ alg: 'RS256', kid }) + '.' + encoded({ iss: google, aud: env.GOOGLE_CLIENT_ID,
      sub: 'subject-1', iat, exp: iat + 120, email, email_verified: true, name: 'External', nonce });
    return Response.json({ access_token: 'synthetic', token_type: 'bearer', expires_in: 300,
      id_token: input + '.' + sign('sha256', Buffer.from(input), privateKey).toString('base64url') });
  });
  async function complete(action) {
    const start = await send(action, { lang: 'fr', callbackURL: 'https://other.example', requestSignUp: true });
    const url = new URL((await start.json()).url);
    nonce = url.searchParams.get('nonce') ?? undefined;
    return send('auth/callback/google?code=mock&state=' + encodeURIComponent(url.searchParams.get('state')));
  }
  await complete('google');
  assert.equal(db.prepare('SELECT count(*) n FROM user').get().n, 0);
  await login();
  const user = db.prepare('SELECT id FROM user').get();
  await complete('google');
  assert.equal(db.prepare('SELECT count(*) n FROM account').get().n, 0);
  const linked = await complete('link-google');
  assert.equal(linked.headers.get('location'), origin + '/fr/#claim');
  assert.equal(db.prepare("SELECT userId FROM account WHERE providerId='google' AND accountId='subject-1'").get().userId, user.id);
  await send('logout', {});
  const result = await complete('google');
  assert.equal(result.headers.get('location'), origin + '/fr/#claim');
  assert.equal((await (await send('thread')).json()).user.id, user.id);
});
