import test from 'node:test';
import { readFileSync } from 'node:fs';
import { providers, start, redeem, profile } from '../apps/docs/community/mobile.mjs';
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
  return { db, env, send, login, otp: () => code };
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
  const setNonce = mockProvider(t, env);
  async function complete(action) {
    const start = await send(action, { lang: 'fr', callbackURL: 'https://other.example', requestSignUp: true });
    const url = new URL((await start.json()).url);
    setNonce(url);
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

function mockProvider(t, env, isApple = false) {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const kid = crypto.randomUUID();
  const encoded = obj => Buffer.from(JSON.stringify(obj)).toString('base64url');
  let nonce;
  t.mock.method(globalThis, 'fetch', async url => {
    if (String(url) === (isApple ? apple + '/auth/keys' : 'https://www.googleapis.com/oauth2/v3/certs')) {
      return Response.json({ keys: [{ ...publicKey.export({ format: 'jwk' }), alg: 'RS256', kid }] });
    }
    assert.equal(String(url), isApple ? apple + '/auth/token' : 'https://oauth2.googleapis.com/token');
    const iat = Math.floor(Date.now()/1000);
    const input = encoded({ alg: 'RS256', kid }) + '.' + encoded({ iss: isApple ? apple : google, aud: isApple ? env.APPLE_CLIENT_ID : env.GOOGLE_CLIENT_ID,
      sub: 'subject-1', iat, exp: iat + 120, email: isApple ? 'relay@example.test' : email, email_verified: isApple ? 'true' : true, name: isApple ? undefined : 'External', nonce });
    return Response.json({ access_token: 'synthetic', token_type: 'bearer', expires_in: 300,
      id_token: input + '.' + sign('sha256', Buffer.from(input), privateKey).toString('base64url') });
  });
  return url => { nonce = url.searchParams.get('nonce') ?? undefined; };
}

function mobileFixture(t, isApple = false) {
  const f = fixture(t);
  const { db, env, send } = f;
  for (const name of ['mobile', 'usernames']) db.exec(readFileSync(new URL('../apps/docs/community/' + name + '.sql', import.meta.url), 'utf8'));
  const setNonce = mockProvider(t, env, isApple);
  const verifier = 'x'.repeat(43);
  const request = async (intent, subject) => ({
    provider: 'google', client_id: 'unstream-ios', redirect_uri: 'app.unstream.player.ios://oauth/callback',
    state: 's'.repeat(43), code_challenge_method: 'S256', response_type: 'code', intent, subject,
    code_challenge: Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))).toString('base64url'),
  });
  const path = url => url.slice((origin + '/api/community/').length);
  async function complete(input, otp) {
    const { url } = await start(env, input);
    const page = await send(path(url));
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Unstream/);
    const yes = new URLSearchParams({ choice: 'allow' });
    if (otp) {
      assert.equal((await send(path(url), yes)).status, 200);
      yes.set('otp', otp());
    }
    const response = await send(path(url), yes);
    assert.equal(response.status, 303);
    assert.equal((await send(path(url), yes)).status, 400);
    const providerURL = new URL(response.headers.get('location'));
    assert.equal(providerURL.origin, isApple ? apple : google);
    setNonce(providerURL);
    const result = new URLSearchParams({ code: 'mock', state: providerURL.searchParams.get('state') });
    let callbackPath = 'auth/callback/google?' + result;
    if (isApple) {
      const post = await send('auth/callback/apple', result, apple);
      assert.equal(post.status, 302);
      callbackPath = path(post.headers.get('location'));
    }
    const done = await send(callbackPath);
    assert.equal(done.status, 303);
    const callback = new URL(done.headers.get('location'));
    assert.equal(callback.href.split('?')[0], input.redirect_uri);
    assert.equal(callback.searchParams.get('state'), input.state);
    return { ...input, code: callback.searchParams.get('code'), grant_type: 'authorization_code', code_verifier: verifier };
  }
  return { ...f, request, complete, path };
}

test('mobile signup is opt-in and its one-use grant is bound to the exact client, verifier, provider and intent', async t => {
  const { env, request, complete, path, send, db } = mobileFixture(t);
  const input = await request('signup');
  assert.deepEqual(await providers(env), []);
  assert.equal(await start(env, input), null);
  env.COMMUNITY_GOOGLE_LOGIN = 'true';
  assert.deepEqual(await providers(env), ['google']);
  for (const bad of [{ client_id: 'fake' }, { redirect_uri: 'https://other.example' }, { code_challenge_method: 'plain' }, { state: '' }, { subject: 'bogus' }]) {
    assert.equal(await start(env, { ...input, ...bad }), null);
  }
  const { url } = await start(env, input);
  assert.equal((await send(path(url), new URLSearchParams({ choice: 'allow' }), 'https://other.example')).status, 403);
  assert.equal((await send(path(url).replace('start', 'finish'))).status, 400);
  db.exec('UPDATE community_mobile SET expires = 1');
  assert.equal((await send(path(url))).status, 400);
  const login = await complete(await request('login'));
  assert.equal(login.code, null);
  assert.equal(db.prepare('SELECT count(*) n FROM user').get().n, 0);
  const code = await complete(input);
  assert.ok(code.code);
  for (const bad of [{ code_verifier: 'y'.repeat(43) }, { intent: 'link' }, { provider: 'apple' },
    { client_id: 'unstream-android', redirect_uri: 'app.unstream.player.android://oauth/callback' }]) {
    assert.equal(await redeem(env, { ...code, ...bad }), null);
  }
  const account = await redeem(env, code);
  assert.equal(account.email, email);
  assert.equal(account.issuer, origin);
  assert.equal(await redeem(env, code), null);
  assert.deepEqual(await profile(env, account.subject), { linkedProviders: ['google'], username: null });
});

test('mobile link re-verifies the bearer owner and never merges by matching email', async t => {
  const { env, request, complete, login, otp, db, send } = mobileFixture(t);
  env.COMMUNITY_GOOGLE_LOGIN = 'true';
  await login();
  const { id } = db.prepare('SELECT id FROM user').get();
  db.prepare("INSERT INTO community_usernames (account_id, username, claimed_at) VALUES (?, 'listener', 1)").run(id);
  assert.equal((await complete(await request('signup'))).code, null);
  assert.equal(db.prepare('SELECT count(*) n FROM account').get().n, 0);
  assert.equal(await start(env, await request('link')), null);
  await send('logout', {});
  db.exec('DELETE FROM community_cooldowns');
  const code = await complete(await request('link', id), otp);
  assert.equal((await redeem(env, code)).subject, id);
  assert.deepEqual(await profile(env, id), { linkedProviders: ['google'], username: 'listener' });
  assert.equal(db.prepare('SELECT count(*) n FROM user').get().n, 1);
  const next = await complete(await request('login'));
  assert.equal((await redeem(env, next)).subject, id);
});

test('Apple mobile signup accepts a relay address and a form return without a display name', async t => {
  const { env, request, complete } = mobileFixture(t, true);
  env.COMMUNITY_APPLE_LOGIN = 'true';
  const registration = { ...await request('signup'), provider: 'apple',
    client_id: 'unstream-android', redirect_uri: 'app.unstream.player.android://oauth/callback' };
  const code = await complete(registration);
  assert.ok(code.code);
  const account = await redeem(env, code);
  assert.equal(account.email, 'relay@example.test');
  assert.equal(account.alias, 'Listener');
  assert.deepEqual((await profile(env, account.subject)).linkedProviders, ['apple']);
});

test('mobile provider pages and expired requests follow the browser language', async t => {
  const { env, request } = mobileFixture(t);
  env.COMMUNITY_GOOGLE_LOGIN = 'true';
  env.AUTH_BLUEPRINT = '/* shared stylesheet */';
  const { url } = await start(env, await request('login'));
  for (const [locale, title] of Object.entries({ en: 'Sign in with', it: 'Accedi con', fr: 'Se connecter avec', es: 'Inicia sesión con' })) {
    const headers = { 'accept-language': locale + '-XX,en;q=0.1' };
    const response = await worker.fetch(new Request(url, { headers }), env);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-language'), locale);
    const html = await response.text();
    assert.ok(html.includes('<html lang="' + locale + '">'));
    assert.ok(html.includes(title + ' Google'));
    assert.ok(html.includes(env.AUTH_BLUEPRINT));
    const expired = await worker.fetch(new Request(url + '&unknown=1', { headers }), env);
    assert.equal(expired.status, 400);
    assert.equal(expired.headers.get('content-language'), locale);
  }
});
