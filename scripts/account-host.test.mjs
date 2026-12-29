import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash, generateKeyPairSync, randomBytes, sign, verify } from 'node:crypto';
import { communityDB } from './helpers/community-db.mjs';
import { providerRelay } from '../apps/api/community/provider-return.mjs';
import { identityPage } from '../apps/api/community/identity-page.mjs';
import { communityActive, communityExchange, introspect, introspectPreferences, oauthExchange } from '../apps/api/community/oauth.mjs';
import worker from '../apps/docs/worker.mjs';
import ingress from '../apps/api/public.mjs';

const apiReturn = (request, env) => ingress.fetch(request, { BACKEND: { fetch: req => worker.fetch(req, env) } });

const apple = 'https://appleid.apple.com';
const google = 'https://accounts.google.com';
const apiCallback = 'https://api.dottape.dev/auth/callback/';
const site = 'https://dottape.dev';
const issuer = 'https://auth.dottape.dev';
const account = 'https://account.dottape.dev/';
const ip = '192.0.2.32';
const email = 'reader@example.test';
const random = () => randomBytes(32).toString('base64url');
const client_id = 'unstream-ios';
const redirect_uri = 'app.unstream.player.ios://oauth/callback';
const scope = 'profile community:read community:write';
const preferences = 'https://api.unstream.app';
const webClient = 'community-web';
const webRedirect = 'https://community.dottape.dev/account/return';

function fixture(t, client = client_id, callbackUri = redirect_uri, requested = scope) {
  const { db, DB } = communityDB(t);
  for (const migration of ['oauth-provider', 'oauth-preferences', 'oauth-desktop', 'oauth-community', 'usernames', 'passkeys']) {
    db.exec(readFileSync(new URL('../apps/docs/community/' + migration + '.sql', import.meta.url), 'utf8'));
  }
  const mail = [];
  const env = {
    DB, BETTER_AUTH_SECRET: random(), COMMUNITY_PILOT_RFC: '0006',
    LOGIN_MAIL: { async sendLoginCode(to, code) { mail.push({ to, code }); return true; } },
  };
  const state = random(), code_verifier = random();
  const authorize = issuer + '/oauth/authorize?' + new URLSearchParams({
    response_type: 'code', client_id: client, redirect_uri: callbackUri, scope: requested, state,
    code_challenge_method: 'S256', code_challenge: createHash('sha256').update(code_verifier).digest('base64url'),
  });
  const webState = random(), verifier = random();
  const communityUrl = (changes = {}) => issuer + '/oauth/authorize?' + new URLSearchParams({
    response_type: 'code', client_id: webClient, redirect_uri: webRedirect, scope: 'profile', state: webState,
    code_challenge_method: 'S256', code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    ...changes,
  });
  const jars = new Map([site, issuer, new URL(account).origin].map(host => [host, new Map()]));
  const handoffs = [];

  async function request(url, fields, source, legacy = false) {
    const target = new URL(url);
    const jar = jars.get(target.origin);
    assert.ok(jar, 'Unexpected identity host');
    assert.equal(target.searchParams.has('token'), false);
    assert.ok(handoffs.every(({ token }) => !url.includes(token)));
    const headers = { 'cf-connecting-ip': ip, 'accept-language': 'en', accept: 'text/html',
      cookie: [...jar].map(([key, value]) => key + '=' + value).join('; ') };
    if (fields) headers.origin = source;
    if (legacy) headers['content-type'] = 'application/json';
    const req = new Request(url, { method: fields ? 'POST' : 'GET', headers,
      body: legacy ? JSON.stringify(fields) : fields instanceof FormData ? fields : fields ? new URLSearchParams(fields) : undefined });
    const res = legacy ? await worker.fetch(req, env) : await identityPage(req, env);
    for (const header of res.headers.getSetCookie()) {
      assert.doesNotMatch(header, /;\s*domain=/i);
      const pair = header.split(';')[0];
      const index = pair.indexOf('=');
      const key = pair.slice(0, index), value = pair.slice(index + 1);
      if (!value || /;\s*max-age=0(?:;|$)/i.test(header)) jar.delete(key);
      else jar.set(key, value);
    }
    return res;
  }

  async function visit(url, fields, source) {
    for (let hop = 0; hop < 16; hop++) {
      const res = await request(url, fields, source);
      if ([302, 303].includes(res.status)) {
        const location = res.headers.get('location');
        assert.ok(location);
        const next = new URL(location, url);
        if (next.origin === apple || next.origin === google) return { provider: next };
        if (next.href.split('?')[0] === webRedirect) {
          assert.equal(next.searchParams.get('state'), webState);
          assert.equal(next.searchParams.get('iss'), issuer);
          assert.ok([...next.searchParams.keys()].every(key => ['state', 'iss', 'code', 'error'].includes(key)));
          return { callback: next.searchParams };
        }
        if (next.href.split('?')[0] === callbackUri) {
          assert.equal(next.searchParams.get('state'), state);
          assert.equal(next.searchParams.has('token'), false);
          return { callback: next.searchParams };
        }
        url = next.href;
        fields = undefined;
        continue;
      }
      const html = await res.text();
      const token = html.match(/<input\b[^>]*name="token"[^>]*value="([^"]+)"/)?.[1];
      if (!token) return { url, html, status: res.status };
      assert.equal(res.status, 200);
      assert.doesNotMatch(html, /<iframe/i);
      const form = html.match(/<form\b[^>]*>/i)?.[0];
      assert.match(form, /method="post"/i);
      const action = form.match(/action="([^"]+)"/)?.[1];
      assert.ok(action);
      source = new URL(url).origin;
      url = new URL(action.replaceAll('&amp;', '&'), url).href;
      handoffs.push({ url, token, source });
      fields = { token };
    }
    assert.fail('Unexpected identity redirect loop');
  }

  function submit(page, action, fields = {}, source = new URL(page.url).origin) {
    assert.equal(page.status, 200);
    assert.ok(page.html.includes('name="action" value="' + action + '"'), 'Missing action ' + action);
    const csrf = page.html.match(/name="csrf" value="([^"]+)"/)?.[1];
    assert.ok(csrf);
    return visit(page.url, { action, csrf, ...fields }, source);
  }

  async function signup(login) {
    assert.equal(login.url, issuer + '/sign-in');
    const otp = await submit(login, 'send', { email });
    assert.equal(mail.length, 1);
    assert.equal(mail[0].to, email);
    const { code } = mail[0];
    const name = await submit(otp, 'verify', { email, code });
    return submit(name, 'register', { email, code, alias: 'Local reader' });
  }

  async function appToken() {
    const consent = await signup(await visit(authorize + '&screen_hint=signup'));
    assert.equal(consent.url, issuer + '/consent');
    assert.match(consent.html, /Unstream/);
    const { callback } = await submit(consent, 'allow');
    const code = callback.get('code');
    assert.ok(code);
    const grant = { grant_type: 'authorization_code', client_id: client, redirect_uri: callbackUri, code_verifier, code };
    if (requested !== scope) grant.resource = preferences;
    const result = await oauthExchange(env, 'token', grant, ip);
    assert.equal(result.status, 200);
    return result.body.access_token;
  }

  async function webGrant({ guest = true } = {}) {
    const page = await visit(communityUrl());
    const consent = guest ? await signup(page) : page;
    assert.equal(consent.url, issuer + '/consent');
    assert.match(consent.html, /Community/);
    assert.match(consent.html, /email/i);
    assert.doesNotMatch(consent.html, /Unstream|community:write|unstream:preferences/);
    const { callback } = await submit(consent, 'allow');
    const code = callback.get('code');
    assert.ok(code);
    return { code, verifier };
  }

  return { env, db, mail, handoffs, request, visit, submit, signup, appToken, authorize, communityUrl, webGrant };
}

function checkProfile(page) {
  assert.equal(page.status, 200);
  assert.equal(page.url, account);
  assert.match(page.html, /Local reader/);
  assert.match(page.html, /name="action" value="logout"/);
}

test('app authorization resumes at a clean consent URL and the old mobile profile link shares sign-in', async t => {
  const { env, visit, mail, appToken } = fixture(t);
  const token = await appToken();
  const claims = await introspect(env, token);
  assert.equal(claims.email, email);
  assert.equal(claims.scope, scope);
  checkProfile(await visit(issuer + '/profile'));
  checkProfile(await visit(account));
  assert.equal(mail.length, 1);
});

test('Community guest sign-in exchanges one code for the verified profile and a revocable grant ID', async t => {
  const { env, db, webGrant } = fixture(t);
  const grant = await webGrant();
  const member = await communityExchange(env, grant, ip);
  const user = db.prepare('SELECT id FROM user WHERE email = ? AND emailVerified = 1').get(email);
  const access = db.prepare('SELECT id FROM oauthAccessToken WHERE userId = ? AND clientId = ?').get(user.id, webClient);
  assert.deepEqual(member, { issuer: site, subject: user.id, email, alias: 'Local reader', grantId: access.id });
  const proof = { grantId: member.grantId, subject: member.subject };
  assert.equal(await communityActive(env, proof), true);
  assert.equal(await communityActive(env, { ...proof, subject: random() }), false);
  assert.equal(await introspect(env, member.grantId), null);
  db.prepare('DELETE FROM oauthConsent WHERE userId = ? AND clientId = ?').run(user.id, webClient);
  assert.equal(await communityActive(env, proof), false);
});

test('Community uses the existing Unstream login and can be revoked independently in the profile', async t => {
  const { env, appToken, webGrant, mail, visit, submit, db } = fixture(t);
  const token = await appToken();
  const mobile = await introspect(env, token);
  const member = await communityExchange(env, await webGrant({ guest: false }), ip);
  assert.equal(mail.length, 1);
  assert.equal(member.subject, mobile.subject);
  const proof = { grantId: member.grantId, subject: member.subject };
  assert.equal(await communityActive(env, proof), true);
  const ios = db.prepare('SELECT id FROM oauthAccessToken WHERE clientId = ?').get(client_id);
  assert.equal(await communityActive(env, { ...proof, grantId: ios.id }), false);
  const profile = await visit(account);
  checkProfile(profile);
  assert.match(profile.html, /name="client_id" value="community-web"/);
  assert.match(profile.html, /name="client_id" value="unstream-ios"/);
  const updated = await submit(profile, 'revoke', { client_id: webClient });
  assert.doesNotMatch(updated.html, /name="client_id" value="community-web"/);
  assert.match(updated.html, /name="client_id" value="unstream-ios"/);
  assert.equal(await communityActive(env, proof), false);
  assert.equal((await introspect(env, token)).subject, mobile.subject);
});

test('Community rejects expired grants even while profile consent remains', async t => {
  const { env, db, webGrant } = fixture(t);
  const { grantId, subject } = await communityExchange(env, await webGrant(), ip);
  const expire = db.prepare('UPDATE oauthAccessToken SET expiresAt = ? WHERE id = ?');
  assert.equal(expire.run(new Date(0).toISOString(), grantId).changes, 1);
  assert.equal(await communityActive(env, { grantId, subject }), false);
});

test('Community rejects another redirect, mobile scopes and non-S256 challenges before sign-in', async t => {
  const { visit, communityUrl, mail } = fixture(t);
  for (const changes of [{ redirect_uri }, { redirect_uri: webRedirect + '/other' }, { scope },
    { scope: 'profile unstream:preferences' }, { code_challenge_method: 'plain' }, { client_id }]) {
    const rejected = await visit(communityUrl(changes));
    assert.equal(rejected.status, 400);
  }
  assert.equal(mail.length, 0);
});

test('reusing a Community code is rejected and revokes the original grant', async t => {
  const { env, webGrant } = fixture(t);
  const grant = await webGrant();
  const { grantId, subject } = await communityExchange(env, grant, ip);
  assert.equal(await communityActive(env, { grantId, subject }), true);
  assert.equal(await communityExchange(env, grant, ip), null);
  assert.equal(await communityActive(env, { grantId, subject }), false);
});

test('Community codes require their own verifier', async t => {
  const { env, webGrant } = fixture(t);
  const grant = await webGrant();
  assert.equal(await communityExchange(env, { ...grant, verifier: random() }, ip), null);
});

test('Community codes cannot be redeemed by the mobile token endpoint', async t => {
  const { env, webGrant } = fixture(t);
  const grant = await webGrant();
  const mobile = await oauthExchange(env, 'token', { grant_type: 'authorization_code', client_id: webClient,
    redirect_uri: webRedirect, code: grant.code, code_verifier: grant.verifier }, ip);
  assert.equal(mobile.status, 400);
});

test('direct account signup and logout span isolated host-only cookie jars', async t => {
  const { visit, signup, submit, mail } = fixture(t);
  const profile = await signup(await visit(account));
  checkProfile(profile);
  await submit(profile, 'logout');
  const login = await visit(account);
  assert.equal(login.url, issuer + '/sign-in');
  assert.match(login.html, /name="email"/);
  assert.doesNotMatch(login.html, /Local reader/);
  assert.equal(mail.length, 1);
});

for (const legacy of ['apple', 'google']) {
  test('hosted ' + legacy + ' rollback leaves the other provider on the API host', async t => {
    const { env, visit, submit } = fixture(t);
    Object.assign(env, {
      COMMUNITY_GOOGLE_LOGIN: 'true', GOOGLE_CLIENT_ID: 'web-google', GOOGLE_CLIENT_SECRET: random(),
      COMMUNITY_APPLE_LOGIN: 'true', APPLE_CLIENT_ID: 'dev.dottape.web', APPLE_CLIENT_SECRET: random(),
      [legacy.toUpperCase() + '_API_CALLBACK']: 'false',
    });
    for (const id of ['apple', 'google']) {
      const result = await submit(await visit(account), 'login-' + id);
      assert.ok(result.provider, id + ' start returned ' + result.status);
      const base = id === legacy ? site + '/api/community/auth/callback/' : apiCallback;
      assert.equal(result.provider.searchParams.get('redirect_uri'), base + id);
    }
  });
}

test('hosted Google login, registration and linking bind the token exchange to the new callback', async t => {
  const { env, visit, submit, signup, db, request: browserRequest } = fixture(t);
  Object.assign(env, { COMMUNITY_GOOGLE_LOGIN: 'true', GOOGLE_CLIENT_ID: 'web-google', GOOGLE_CLIENT_SECRET: random() });
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const kid = crypto.randomUUID();
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  let subject = 'google-one', nonce;
  const exchanges = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (String(url) === 'https://www.googleapis.com/oauth2/v3/certs') {
      return Response.json({ keys: [{ ...publicKey.export({ format: 'jwk' }), alg: 'RS256', kid }] });
    }
    assert.equal(String(url), 'https://oauth2.googleapis.com/token');
    exchanges.push(new URLSearchParams(init.body).get('redirect_uri'));
    const iat = Math.floor(Date.now() / 1000);
    const input = encode({ alg: 'RS256', kid }) + '.' + encode({
      iss: google, aud: env.GOOGLE_CLIENT_ID, sub: subject, iat, exp: iat + 120,
      email: subject + '@example.test', email_verified: true, nonce,
    });
    return Response.json({ access_token: 'synthetic', token_type: 'bearer', expires_in: 300,
      id_token: input + '.' + sign('sha256', Buffer.from(input), privateKey).toString('base64url') });
  });
  async function complete(page, intent, legacy = false) {
    if (legacy) env.GOOGLE_API_CALLBACK = 'false';
    else delete env.GOOGLE_API_CALLBACK;
    const { provider } = await submit(page, intent + '-google');
    assert.equal(provider.origin, google);
    const callback = provider.searchParams.get('redirect_uri');
    assert.equal(callback, legacy ? site + '/api/community/auth/callback/google' : apiCallback + 'google');
    nonce = provider.searchParams.get('nonce') ?? undefined;
    const params = new URLSearchParams({ state: provider.searchParams.get('state'), code: random() });
    // Changing the rollout flag during authorization must not change the exchange.
    env.GOOGLE_API_CALLBACK = legacy ? 'true' : 'false';
    const other = legacy ? apiCallback + 'google' : site + '/api/community/auth/callback/google';
    assert.equal((await providerRelay(new Request(other + '?' + params), env)).status, 400);
    const relay = await (legacy ? providerRelay : apiReturn)(new Request(callback + '?' + params), env);
    assert.equal(relay.status, 303);
    const location = relay.headers.get('location');
    assert.equal(location, new URL(page.url).origin + '/return/google?' + params);
    const result = await visit(location);
    assert.equal(exchanges.at(-1), callback);
    assert.equal((await browserRequest(location)).status, 400);
    return result;
  }
  const created = await complete(await visit(account), 'signup');
  assert.equal(created.url, account);
  await submit(created, 'logout');
  const returning = await complete(await visit(account), 'login', true);
  assert.equal(returning.url, account);
  await submit(returning, 'logout');
  subject = 'google-two';
  const owner = await signup(await visit(account));
  const linked = await complete(owner, 'link');
  checkProfile(linked);
  assert.doesNotMatch(linked.html, /value="link-google"/);
  assert.equal(db.prepare('SELECT count(*) n FROM user').get().n, 2);
  assert.equal(exchanges.length, 3);
});

function appleFixture(t) {
  const browser = fixture(t);
  const { env, visit, submit } = browser;
  const signing = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  Object.assign(env, { COMMUNITY_APPLE_LOGIN: 'true', APPLE_CLIENT_ID: 'dev.dottape.web',
    APPLE_TEAM_ID: 'TEAM123456', APPLE_KEY_ID: 'SIGN123456',
    APPLE_PRIVATE_KEY: signing.privateKey.export({ format: 'pem', type: 'pkcs8' }),
  });
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const kid = crypto.randomUUID();
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  let claims;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (String(url) === apple + '/auth/keys') {
      return Response.json({ keys: [{ ...publicKey.export({ format: 'jwk' }), alg: 'RS256', kid }] });
    }
    assert.equal(String(url), apple + '/auth/token');
    const iat = Math.floor(Date.now() / 1000);
    const body = new URLSearchParams(init.body);
    assert.equal(body.get('client_id'), env.APPLE_CLIENT_ID);
    assert.equal(body.get('redirect_uri'), apiCallback + 'apple');
    const [header, payload, signature] = body.get('client_secret').split('.');
    assert.ok(verify('sha256', Buffer.from(header + '.' + payload), {
      key: signing.publicKey, dsaEncoding: 'ieee-p1363',
    }, Buffer.from(signature, 'base64url')));
    const decode = part => JSON.parse(Buffer.from(part, 'base64url'));
    assert.deepEqual(decode(header), { alg: 'ES256', kid: env.APPLE_KEY_ID });
    const jwt = decode(payload);
    assert.equal(jwt.sub, env.APPLE_CLIENT_ID);
    assert.equal(jwt.iss, env.APPLE_TEAM_ID);
    assert.equal(jwt.aud, apple);
    assert.ok(jwt.iat <= iat && jwt.exp > iat && jwt.exp <= iat + 300);
    const input = encode({ alg: 'RS256', kid }) + '.' + encode({
      iss: apple, aud: env.APPLE_CLIENT_ID, sub: 'apple-subject', iat, exp: iat + 120,
      email_verified: 'true', ...claims,
    });
    return Response.json({ access_token: 'synthetic', token_type: 'bearer', expires_in: 300,
      id_token: input + '.' + sign('sha256', Buffer.from(input), privateKey).toString('base64url') });
  });

  async function complete(page, intent, address, overrides = {}) {
    const { provider } = await submit(page, intent + '-apple');
    assert.equal(provider?.pathname, '/auth/authorize');
    const params = provider.searchParams;
    assert.equal(params.get('client_id'), env.APPLE_CLIENT_ID);
    assert.equal(params.get('response_mode'), 'form_post');
    const callback = params.get('redirect_uri');
    assert.equal(callback, apiCallback + 'apple');
    assert.ok(params.get('nonce'));
    assert.equal(params.get('scope'), 'email');
    claims = { email: address, nonce: params.get('nonce'), ...overrides };
    const state = params.get('state'), code = random();
    const relay = await apiReturn(new Request(callback, {
      method: 'POST', headers: { origin: apple },
      body: new URLSearchParams({ state, code, id_token: 'untrusted', user: JSON.stringify({ email: 'other@example.test' }) }),
    }), env);
    assert.equal(relay.status, 303);
    const location = relay.headers.get('location');
    assert.equal(location, new URL(page.url).origin + '/return/apple?state=' + state + '&code=' + code);
    const result = await visit(location);
    assert.equal((await browser.request(location)).status, 400);
    return result;
  }
  return { ...browser, complete };
}

test('hosted Apple login needs explicit signup and recognizes a returning private relay user', async t => {
  const { db, visit, submit, complete, mail } = appleFixture(t);
  const relay = 'private@privaterelay.appleid.com';
  const guest = await complete(await visit(account), 'login', relay);
  assert.equal(db.prepare('SELECT count(*) n FROM user').get().n, 0);
  const profile = await complete(guest, 'signup', relay);
  assert.equal(db.prepare('SELECT name FROM user').get().name, 'Listener');
  assert.equal(profile.url, account);
  assert.ok(profile.html.includes(relay));
  assert.doesNotMatch(profile.html, /value="link-apple"/);
  await submit(profile, 'logout');
  const returning = await complete(await visit(account), 'login', relay);
  assert.equal(returning.url, account);
  assert.ok(returning.html.includes(relay));
  assert.equal(db.prepare('SELECT count(*) n FROM user').get().n, 1);
  assert.equal(mail.length, 0);
});

test('hosted Apple signup cannot merge by email and fresh linking preserves the existing profile', async t => {
  const { db, visit, submit, signup, complete, mail } = appleFixture(t);
  const profile = await signup(await visit(account));
  const { id } = db.prepare('SELECT id FROM user').get();
  await submit(profile, 'logout');
  const guest = await complete(await visit(account), 'signup', email);
  assert.equal(guest.url, issuer + '/sign-in');
  assert.equal(db.prepare("SELECT count(*) n FROM account WHERE providerId='apple'").get().n, 0);
  db.exec('UPDATE community_cooldowns SET sent = sent - 61');
  const otp = await submit(guest, 'send', { email });
  const owner = await submit(otp, 'verify', { email, code: mail.at(-1).code });
  checkProfile(owner);
  const relay = 'different@privaterelay.appleid.com';
  const linked = await complete(owner, 'link', relay);
  checkProfile(linked);
  assert.doesNotMatch(linked.html, /value="link-apple"/);
  assert.equal(db.prepare("SELECT userId FROM account WHERE providerId='apple' AND accountId='apple-subject'").get().userId, id);
  await submit(linked, 'logout');
  checkProfile(await complete(await visit(account), 'login', relay));
  assert.equal(db.prepare('SELECT count(*) n FROM user').get().n, 1);
});

test('Apple signup refuses a mismatched nonce or an unverified email', async t => {
  const { db, visit, complete } = appleFixture(t);
  for (const claims of [{ nonce: 'another-attempt' }, { email_verified: 'false' }]) {
    const guest = await complete(await visit(account), 'signup', email, claims);
    assert.equal(guest.url, issuer + '/sign-in');
    assert.equal(db.prepare('SELECT count(*) n FROM user').get().n, 0);
  }
});

test('a stale hosted profile must sign in again before linking Apple', async t => {
  const { db, visit, signup, submit } = appleFixture(t);
  const profile = await signup(await visit(account));
  db.exec('UPDATE session SET createdAt = createdAt - 601000');
  const guest = await submit(profile, 'link-apple');
  assert.equal(guest.url, issuer + '/sign-in');
  assert.match(guest.html, /value="login-apple"/);
  assert.equal(db.prepare("SELECT count(*) n FROM account WHERE providerId='apple'").get().n, 0);
});

test('new app, community and account sign-ins never detour through the legacy site', async t => {
  for (const flow of ['account', 'app', 'community']) {
    const { request, authorize, communityUrl } = fixture(t);
    const start = { account: issuer + '/account', app: authorize, community: communityUrl() }[flow];
    const redirect = await request(start);
    assert.equal(redirect.headers.get('location'), issuer + '/sign-in', flow);
    const login = await request(issuer + '/sign-in');
    assert.equal(login.status, 200);
  }
});

test('a prior apex session is adopted once without another email and handoff tokens cannot be replayed', async t => {
  const { request, visit, mail, handoffs } = fixture(t);
  const api = site + '/api/community/';
  assert.equal((await request(api + 'code?rfc=0006', { email }, site, true)).status, 200);
  assert.equal((await request(api + 'verify?rfc=0006', { email, code: mail[0].code, alias: 'Local reader' }, site, true)).status, 200);
  checkProfile(await visit(site + '/sign-in'));
  assert.equal(mail.length, 1);
  assert.ok(handoffs.length);
  for (const { url, token, source } of handoffs) {
    assert.equal((await request(url, { token }, 'https://unrelated.invalid')).status, 403);
    const replay = await request(url, { token }, source);
    assert.ok(replay.status >= 400 && replay.status < 500);
  }
});

test('cross-origin login submission fails before sending mail', async t => {
  const { visit, submit, mail } = fixture(t);
  const login = await visit(account);
  const result = await submit(login, 'send', { email }, 'https://unrelated.invalid');
  assert.equal(result.status, 403);
  assert.equal(mail.length, 0);
});

// Both requests deliberately run outside the browser cookie jars used for OAuth.
function issue(env, token, client = client_id) {
  return identityPage(new Request(issuer + '/profile-ticket', {
    method: 'POST', body: JSON.stringify({ client_id: client }),
    headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', 'cf-connecting-ip': ip },
  }), env);
}

async function ticketFor(env, token, client = client_id) {
  const res = await issue(env, token, client);
  assert.equal(res.status, 200);
  const payload = await res.json();
  assert.deepEqual(Object.keys(payload), ['ticket']);
  assert.match(payload.ticket, /^[\w-]{43}$/);
  return payload.ticket;
}

async function present(env, ticket, origin = new URL(account).origin) {
  const res = await identityPage(new Request(account, {
    method: 'POST', body: new URLSearchParams({ ticket }),
    headers: { origin, 'cf-connecting-ip': ip, accept: 'text/html' },
  }), env);
  for (const cookie of res.headers.getSetCookie()) assert.doesNotMatch(cookie, /session_token/);
  assert.ok(!res.headers.get('location')?.includes(ticket));
  return res;
}

async function denied(res) {
  if ([302, 303].includes(res.status)) {
    assert.equal(new URL(res.headers.get('location'), account).origin, issuer);
  } else assert.ok(res.status >= 400 && res.status < 500, 'Unexpected ticket response ' + res.status);
  assert.doesNotMatch(await res.text(), /Local reader/);
}

test('the mobile profile ticket is client-bound, single use and limited to reading a profile', async t => {
  const { env, appToken } = fixture(t);
  const token = await appToken();
  for (const response of [await issue(env, token, 'unstream-android'), await issue(env, 'dt_' + random())]) {
    assert.ok(response.status >= 400 && response.status < 500);
  }
  await denied(await present(env, random()));
  const ticket = await ticketFor(env, token);
  await denied(await present(env, ticket, 'https://unrelated.invalid'));
  const profile = await present(env, ticket);
  assert.equal(profile.status, 200);
  const html = await profile.text();
  assert.match(html, /Local reader/);
  assert.doesNotMatch(html, /value="(?:logout|revoke|link-[^"]+)"|data-passkey|session_token/);
  assert.ok(!html.includes(ticket) && !html.includes(token));
  await denied(await present(env, ticket));
});

test('profile tickets require exact scope and resource arrays on both stored grants', async t => {
  const { env, db, appToken } = fixture(t);
  const token = await appToken();
  for (const table of ['oauthConsent', 'oauthAccessToken']) {
    for (const field of ['resources', 'scopes']) {
      const original = db.prepare('SELECT ' + field + ' AS value FROM ' + table).get().value;
      const update = db.prepare('UPDATE ' + table + ' SET ' + field + ' = ?');
      const values = JSON.parse(original);
      for (const invalid of [values.join(' ') + '.invalid', {}, [...values, null], values.map(v => v + '.invalid')]) {
        const ticket = await ticketFor(env, token);
        update.run(JSON.stringify(invalid));
        await denied(await present(env, ticket));
        if (table === 'oauthConsent') assert.equal(await introspect(env, token), null);
        update.run(original);
      }
    }
  }
  assert.equal((await present(env, await ticketFor(env, token))).status, 200);
});

test('a ticket issued before grant revocation cannot open the mobile profile', async t => {
  const { env, appToken } = fixture(t);
  const token = await appToken();
  const ticket = await ticketFor(env, token);
  assert.equal((await oauthExchange(env, 'revoke', { client_id, token }, ip)).status, 200);
  assert.equal(await introspect(env, token), null);
  await denied(await present(env, ticket));
  assert.equal((await issue(env, token)).ok, false);
});

test('an expired profile ticket cannot open the account even with a current OAuth grant', async t => {
  const { env, db, appToken } = fixture(t);
  const token = await appToken();
  const ticket = await ticketFor(env, token);
  const expire = db.prepare("UPDATE verification SET expiresAt = ? WHERE identifier LIKE 'profile-ticket:%'");
  assert.equal(expire.run(new Date(0).toISOString()).changes, 1);
  assert.equal((await introspect(env, token)).active, true);
  await denied(await present(env, ticket));
});

const desktop = [
  ['unstream-macos', 'app.unstream.player.macos://oauth/callback', 'Unstream macOS'],
  ['unstream-windows', 'http://127.0.0.1:46251/oauth/callback', 'Unstream Windows'],
  ['unstream-linux', 'http://127.0.0.1:46252/oauth/callback', 'Unstream Linux'],
];

for (const [client, uri, label] of desktop) {
  test(label + ' uses the registered callback, separate consent, profile ticket and revocable preferences', async t => {
    const { env, appToken, visit, submit } = fixture(t, client, uri, scope + ' unstream:preferences');
    const token = await appToken();
    const claims = await introspect(env, token);
    assert.equal(claims.client_id, client);
    assert.equal(claims.scope, scope);
    const settings = await introspectPreferences(env, token);
    assert.equal(settings.audience, preferences);
    assert.equal(settings.client_id, client);
    assert.equal(settings.subject, claims.subject);
    assert.equal((await issue(env, token, client_id)).status, 401);
    const ticket = await ticketFor(env, token, client);
    assert.equal((await present(env, ticket)).status, 200);
    await denied(await present(env, ticket));
    const page = await visit(account);
    assert.ok(page.html.includes(label));
    await submit(page, 'revoke', { client_id: client });
    assert.equal(await introspect(env, token), null);
    assert.equal(await introspectPreferences(env, token), null);
  });
}

test('native redirects must match the complete URI at authorization and token exchange', async t => {
  const { env, request, communityUrl, mail } = fixture(t);
  for (const [client, uri] of desktop) {
    for (const invalid of [uri + '/', uri + '?extra=true', uri + '#fragment', redirect_uri,
      'http://localhost:46251/oauth/callback', 'http://127.0.0.1:46253/oauth/callback',
      ...desktop.filter(([id]) => client !== id).map(([, callback]) => callback)]) {
      const fields = { client_id: client, redirect_uri: invalid };
      const rejected = await request(communityUrl({ ...fields, scope }));
      assert.equal(rejected.status, 400);
      assert.equal(rejected.headers.get('location'), null);
      const exchange = await oauthExchange(env, 'token', { ...fields, grant_type: 'authorization_code',
        code: random(), code_verifier: random() }, ip);
      assert.equal(exchange.body.error, 'invalid_request');
    }
    const insecure = communityUrl({ client_id: client, redirect_uri: uri, scope, code_challenge_method: 'plain' });
    assert.equal((await request(insecure)).status, 400);
  }
  assert.equal(mail.length, 0);
});

test('desktop registration is additive, repeatable and preserves disabled clients', t => {
  const { db } = fixture(t);
  const clients = () => db.prepare('SELECT * FROM oauthClient ORDER BY clientId').all();
  db.exec("UPDATE oauthClient SET disabled = 1 WHERE clientId = 'unstream-linux'");
  const before = clients();
  db.exec(readFileSync(new URL('../apps/docs/community/oauth-desktop.sql', import.meta.url), 'utf8'));
  assert.deepEqual(clients(), before);
  for (const [client, uri, name] of desktop) {
    const row = before.find(item => item.clientId === client);
    assert.equal(row.name, name);
    assert.deepEqual(JSON.parse(row.redirectUris), [uri]);
    assert.deepEqual([row.applicationType, row.subjectType, row.tokenEndpointAuthMethod, row.clientSecret],
      ['native', 'public', 'none', null]);
    assert.deepEqual([row.skipConsent, row.requirePKCE], [0, 1]);
    assert.deepEqual(JSON.parse(row.scopes), [...scope.split(' '), 'unstream:preferences']);
    const grants = db.prepare('SELECT resourceId FROM oauthClientResource WHERE clientId = ? ORDER BY resourceId').all(client);
    assert.deepEqual(grants.map(row => row.resourceId), [preferences, 'https://community.dottape.dev']);
  }
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
});

test('the account editor accepts multiple organization types and a bounded multipart logo', async t => {
  const { db, request, visit, signup, submit } = fixture(t);
  const url = account + 'organizations';
  const origin = new URL(url).origin;
  await signup(await visit(account));
  db.exec("INSERT INTO community_usernames(account_id,username,claimed_at) SELECT id, 'frnwtr', unixepoch() FROM user");
  for (const migration of ['oauth-developers', 'oauth-organizations', 'account-organizations']) {
    db.exec(readFileSync(new URL('../apps/docs/community/' + migration + '.sql', import.meta.url), 'utf8'));
  }
  const created = await submit(await visit(url), 'create', { name: 'Test Artist' });
  const data = new FormData();
  data.set('csrf', created.html.match(/name="csrf" value="([^"]+)"/)[1]);
  data.set('action', 'saveProfile');
  data.set('group', db.prepare('SELECT organizationId FROM account_organizations').get().organizationId);
  data.append('types', 'artist');
  data.append('types', 'creator');
  data.set('username', 'test_artist');
  data.set('published', 'yes');
  data.append('username', 'second_artist');
  assert.equal((await request(url, data, origin)).status, 400);
  data.set('username', 'test_artist');
  data.set('logo', new Blob([new Uint8Array(160 * 1024)]), 'large.png');
  assert.equal((await request(url, data, origin)).status, 400);
  const logo = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0cUAAAAASUVORK5CYII=', 'base64');
  data.set('logo', new Blob([logo], { type: 'image/png' }), 'avatar.png');
  assert.equal((await request(url, data, origin)).status, 303);
  const row = db.prepare('SELECT types, logo, published FROM organization_profiles').get();
  assert.deepEqual(JSON.parse(row.types), ['artist', 'creator']);
  assert.equal(row.published, 1);
  assert.equal(row.logo, 'data:image/png;base64,' + logo.toString('base64'));
  assert.match((await visit(url)).html, /dottape.dev\/@test_artist\//);
});

test('organization forms require account host, verified session, origin and unique CSRF token', async t => {
  const { db, request, visit, signup, submit } = fixture(t);
  const url = account + 'organizations';
  assert.equal((await request(url)).headers.get('location'), issuer + '/account');
  assert.equal((await request(issuer + '/organizations')).status, 404);
  const profile = await signup(await visit(account));
  assert.ok(profile.html.includes('href="' + url + '"'));
  db.exec("INSERT INTO community_usernames(account_id,username,claimed_at) SELECT id, 'frnwtr', unixepoch() FROM user");
  for (const migration of ['oauth-developers', 'oauth-organizations', 'account-organizations']) {
    db.exec(readFileSync(new URL('../apps/docs/community/' + migration + '.sql', import.meta.url), 'utf8'));
  }
  const screen = await visit(url);
  assert.equal(screen.status, 200);
  assert.match(screen.html, /Create organization/);
  const fields = { name: 'Test Org' };
  const origin = new URL(url).origin;
  assert.equal((await submit(screen, 'create', fields, issuer)).status, 403);
  assert.equal((await submit(screen, 'create', { ...fields, csrf: 'invalid' })).status, 403);
  assert.equal((await request(url, [['action','create'],['action','rename']], origin)).status, 400);
  const created = await submit(screen, 'create', fields);
  assert.equal(created.status, 200);
  assert.match(created.html, /<h2>Test Org<\/h2>/);
  assert.equal((await submit(screen, 'create', fields)).status, 403);
  assert.equal(db.prepare('SELECT count(*) n FROM account_organizations').get().n, 1);
  const translated = await submit(created, 'language', { lang: 'it' });
  assert.match(translated.html, /Organizzazioni/);
  assert.equal((await submit(translated, 'create', { name: ' ' })).status, 409);
  await submit(profile, 'logout');
  assert.equal((await request(url)).headers.get('location'), issuer + '/account');
});

test('personal and organization links to websites, music and social profiles are opt-in and separate from private contacts', async t => {
  const { env, db, visit, request, submit, signup } = fixture(t);
  const links = account + 'links';
  const base = 'https://dottape.dev/';
  const get = (path, method = 'GET') => worker.fetch(new Request(base + path, { method }), env);
  const root = await signup(await visit(account));
  assert.ok(root.html.includes('href="' + links + '"'));
  db.exec(`INSERT INTO community_usernames(account_id,username,claimed_at,contact_email,contact_url)
    SELECT id,'frnwtr',unixepoch(),'contact@hidden.example','https://hidden.example' FROM user`);
  for (const migration of ['oauth-developers', 'oauth-organizations', 'account-organizations', 'profile-links']) {
    db.exec(readFileSync(new URL('../apps/docs/community/' + migration + '.sql', import.meta.url), 'utf8'));
  }
  assert.equal((await get('@frnwtr/')).status, 404);
  const page = await visit(links);
  assert.doesNotMatch(page.html, /hidden\.example|Local reader/);
  const data = { kind: 'person', handle: 'frnwtr', url0: 'https://homepage.example',
    url1: 'https://open.spotify.com/user/example', url2: 'https://secret.example' };
  const draft = await submit(page, 'saveLinks', data);
  assert.match(draft.html, /homepage\.example/);
  assert.equal((await get('@frnwtr/')).status, 404);
  assert.equal((await request(links, { csrf: 'wrong', action: 'saveLinks', ...data }, new URL(account).origin)).status,403);
  assert.match(page.html, /name="url11"/);
  assert.match(page.html, /Facebook/);
  const publish = { ...data, show0: 'yes', show1: 'yes',
    url3: 'https://www.facebook.com/example', show3: 'yes',
    url4: 'https://instagram.com/example', show4: 'yes',
    url5: 'https://x.com/example', show5: 'yes',
    url6: 'https://www.threads.com/@example', show6: 'yes',
    url7: 'https://bsky.app/profile/example.test', show7: 'yes',
    url8: 'https://www.tiktok.com/@example', show8: 'yes',
    url9: 'https://www.youtube.com/@example', show9: 'yes',
    url10: 'https://www.linkedin.com/company/example', show10: 'yes',
    url11: 'https://www.bandcamp.com/example', show11: 'yes' };
  assert.equal((await submit(await visit(links),'saveLinks',publish,'https://foreign.example')).status,403);
  for (const url0 of ['http://example.org','https://user@site.example','javascript:alert(1)',data.url1]) {
    assert.equal((await submit(await visit(links),'saveLinks',{ ...publish, url0 })).status,409);
  }
  await submit(await visit(links),'saveLinks',publish);
  for (const prefix of ['', 'it/', 'fr/', 'es/']) {
    const response = await get(prefix + '@frnwtr/');
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'),'no-store');
    const html = await response.text();
    assert.match(html,/schema.org\/Person"/);
    assert.match(html,/https:\/\/homepage.example\//);
    for (const service of ['Spotify', 'Facebook', 'Instagram', 'X', 'Threads', 'Bluesky', 'TikTok', 'YouTube', 'LinkedIn', 'Bandcamp']) {
      assert.ok(html.includes('<dt>' + service + '</dt>'), service);
    }
    assert.doesNotMatch(html,/hidden\.example|secret\.example|Local reader|mailto:|<iframe/);
  }
  assert.equal((await get('@frnwtr/','HEAD')).status,200);
  await submit(await visit(links),'saveLinks',data);
  assert.equal((await get('@frnwtr/')).status,404);
  const orgs = account + 'organizations';
  await submit(await visit(orgs),'create',{ name: 'Local Press' });
  const group = db.prepare('SELECT organizationId FROM account_organizations').get().organizationId;
  const org = { group, types: 'publisher', username: 'test_press' };
  await submit(await visit(orgs),'saveProfile',org);
  const groupLinks = { kind: 'organization', handle: 'test_press',
    url0: 'https://music.apple.com/profile/example', show0: 'yes',
    url1: 'https://www.facebook.com/press', show1: 'yes',
    url2: 'https://instagram.com/hidden', url3: 'https://instagram.com.example/press', show3: 'yes',
    url11: 'https://twitter.com/press', show11: 'yes' };
  const chooser = await visit(links);
  assert.equal(chooser.html.match(/<details class="org-profile" name="profile-editor">/g)?.length, 2);
  assert.match(chooser.html, /<summary>Local Press · @test_press<\/summary>\s*<div id="links-test_press"/);
  const csrf = chooser.html.match(/name="csrf" value="([^"]+)"/)?.[1];
  const saved = await request(links, { csrf, action: 'saveLinks', ...groupLinks }, new URL(account).origin);
  assert.equal(saved.headers.get('location'), links + '#links-test_press');
  assert.equal((await get('@test_press/')).status,404);
  await submit(await visit(orgs),'saveProfile',{ ...org, published: 'yes' });
  const html = await (await get('@test_press/')).text();
  assert.match(html,/Apple Music<\/dt>/);
  assert.match(html,/<dt>Facebook<\/dt>/);
  assert.match(html,/<dt>X<\/dt>/);
  assert.doesNotMatch(html,/<dt>Instagram<\/dt>|instagram\.com\/hidden/);
  assert.doesNotMatch(html,/homepage\.example|secret\.example/);
  const stale = await visit(links);
  db.prepare("DELETE FROM member WHERE organizationId=?").run(group);
  assert.equal((await submit(stale,'saveLinks',groupLinks)).status,409);
  assert.doesNotMatch((await visit(links)).html,/music.apple.com/);
});
