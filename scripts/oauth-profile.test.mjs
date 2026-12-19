import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { communityDB } from './helpers/community-db.mjs';
import { oauthExchange, introspect, introspectPreferences } from '../apps/docs/community/oauth.mjs';
import worker from '../apps/docs/worker.mjs';

const origin = 'https://dottape.dev';
const google = 'https://accounts.google.com';
const base = origin + '/api/community/oauth';
const email = 'reader@example.test';
const ip = '192.0.2.31';
const scope = 'profile community:read community:write';
const random = () => randomBytes(32).toString('base64url');

const preferences = 'https://api.unstream.app';
const extended = scope + ' unstream:preferences';
function fixture(t, platform = 'ios', requested = scope) {
  const { db, DB } = communityDB(t);
  for (const migration of ['oauth-provider', 'oauth-preferences', 'usernames']) {
    db.exec(readFileSync(new URL('../apps/docs/community/' + migration + '.sql', import.meta.url), 'utf8'));
  }
  const mail = [];
  const env = {
    DB, BETTER_AUTH_SECRET: random(), COMMUNITY_PILOT_RFC: '0006',
    LOGIN_MAIL: { async sendLoginCode(to, code) { mail.push({ to, code }); return true; } },
  };
  const cookies = new Map();
  const client_id = 'unstream-' + platform;
  const redirect_uri = 'app.unstream.player.' + platform + '://oauth/callback';
  const state = random(), code_verifier = random();
  const query = new URLSearchParams({
    response_type: 'code', client_id, redirect_uri, scope: requested, state,
    code_challenge_method: 'S256', code_challenge: createHash('sha256').update(code_verifier).digest('base64url'),
  });
  const authorize = base + '/authorize?' + query;

  // The fake browser sends cookies only to the issuer host and never follows an external redirect.
  async function visit(url, fields, source = origin) {
    for (let hop = 0; hop < 8; hop++) {
      assert.equal(new URL(url).origin, origin);
      const headers = { 'cf-connecting-ip': ip, accept: 'text/html', 'accept-language': 'en',
        cookie: [...cookies].map(([key, value]) => key + '=' + value).join('; ') };
      if (fields) headers.origin = source;
      const response = await worker.fetch(new Request(url, {
        method: fields ? 'POST' : 'GET', headers, body: fields ? new URLSearchParams(fields) : undefined,
      }), env);
      for (const header of response.headers.getSetCookie()) {
        const pair = header.split(';')[0];
        const name = pair.slice(0, pair.indexOf('='));
        const value = pair.slice(name.length + 1);
        if (!value || /;\s*max-age=0(?:;|$)/i.test(header)) cookies.delete(name);
        else cookies.set(name, value);
      }
      if (![302, 303].includes(response.status)) return { url, status: response.status, html: await response.text() };
      const location = response.headers.get('location');
      assert.ok(location);
      const target = new URL(location, url);
      if (target.origin === google) return { provider: target };
      if (target.origin !== origin) {
        assert.equal(target.href.split('?')[0], redirect_uri);
        assert.equal(target.searchParams.get('state'), state);
        if (target.searchParams.has('iss')) assert.equal(target.searchParams.get('iss'), 'https://auth.dottape.dev');
        return { url, status: response.status, callback: target.searchParams };
      }
      url = target.href;
      fields = undefined;
    }
    assert.fail('Unexpected authorization redirect loop');
  }

  async function submit(page, action, fields = {}, source) {
    assert.equal(page.status, 200);
    assert.ok(page.html.includes('name="action" value="' + action + '"'), 'Missing form action ' + action);
    const csrf = page.html.match(/name="csrf" value="([^"]+)"/)?.[1];
    assert.ok(csrf);
    return visit(page.url, { action, csrf, ...fields }, source);
  }

  async function signup() {
    const login = await visit(authorize + '&screen_hint=signup');
    assert.doesNotMatch(login.html, /name="alias"/);
    const check = await submit(login, 'send', { email });
    assert.equal(mail.length, 1);
    const { to, code } = mail[0];
    assert.equal(to, email);
    assert.match(code, /^\d{6}$/);
    assert.doesNotMatch(check.html, /name="alias"/);
    const name = await submit(check, 'verify', { email, code });
    assert.match(name.html, /name="alias"/);
    const consent = await submit(name, 'register', { email, code, alias: 'Local reader' });
    assert.match(consent.html, /Local reader/);
    assert.match(consent.html, /Unstream/);
    return consent;
  }

  async function approve(consent) {
    const callback = (await submit(consent ?? await signup(), 'allow')).callback;
    assert.ok(callback?.get('code'));
    assert.deepEqual([...callback.keys()].sort(), callback.has('iss') ? ['code', 'iss', 'state'] : ['code', 'state']);
    return { client_id, redirect_uri, code_verifier, grant_type: 'authorization_code', code: callback.get('code') };
  }
  async function exchange(data) {
    const result = await oauthExchange(env, 'token', data, ip);
    assert.equal(result?.status, 200);
    const { access_token, token_type, expires_in, refresh_token } = result.body;
    assert.equal(token_type.toLowerCase(), 'bearer');
    assert.match(access_token, /^dt_[A-Za-z0-9_-]{43}$/);
    assert.ok(expires_in > 0 && expires_in <= 604800);
    assert.equal(refresh_token, undefined);
    return access_token;
  }
  return { db, env, mail, client_id, visit, submit, signup, approve, exchange, authorize };
}

test('a concurrent replay of one send keeps both responses usable with the same code', async t => {
  const { visit, authorize, submit, mail } = fixture(t);
  const login = await visit(authorize);
  const pages = await Promise.all([submit(login, 'send', { email }), submit(login, 'send', { email })]);
  assert.equal(mail.length, 1);
  for (const page of pages) {
    assert.match(page.html, /autocomplete="one-time-code"/);
    assert.ok(page.html.includes(email));
    assert.doesNotMatch(page.html, /role="alert"/);
    assert.match(page.html, /Use the latest code/);
  }
  const recovered = await submit(await visit(authorize), 'existing', { email: email.toUpperCase() });
  assert.equal(mail.length, 1);
  const name = await submit(recovered, 'verify', { email, code: mail[0].code });
  assert.match(name.html, /name="alias"/);
});

test('reopening login within one minute reuses the delivered code without extending the cooldown', async t => {
  const { visit, authorize, submit, mail, db } = fixture(t);
  const first = await submit(await visit(authorize), 'send', { email });
  const clean = html => html.replaceAll(/nonce="[^"]+"/g, 'nonce').replaceAll(/name="csrf" value="[^"]+"/g, 'csrf');
  db.exec('UPDATE community_cooldowns SET sent = sent - 30');
  const reserved = db.prepare('SELECT sent FROM community_cooldowns').get().sent;
  const again = await submit(await visit(authorize), 'send', { email: email.toUpperCase() });
  assert.equal(clean(again.html), clean(first.html));
  assert.equal(mail.length, 1);
  assert.equal(db.prepare('SELECT sent FROM community_cooldowns').get().sent, reserved);
  assert.equal(db.prepare("SELECT count FROM rateLimit WHERE id='pilot-mail'").get().count, 1);
  const next = await submit(again, 'verify', { email, code: mail[0].code });
  assert.match(next.html, /name="alias"/);
});

test('direct code entry requires a valid address and neither reserves mail nor discloses an account', async t => {
  const { visit, authorize, submit, mail, db } = fixture(t, 'android');
  const login = await visit(authorize);
  const invalid = await submit(login, 'existing', { email: 'bad' });
  assert.match(invalid.html, /Check your email address/);
  const otp = await submit(invalid, 'existing', { email });
  assert.match(otp.html, /autocomplete="one-time-code"/);
  assert.doesNotMatch(otp.html, /name="alias"|role="alert"/);
  const change = await submit(otp, 'change', { email });
  assert.ok(change.html.includes('value="' + email + '"'));
  assert.equal(mail.length, 0);
  assert.equal(db.prepare('SELECT count(*) AS n FROM community_cooldowns').get().n, 0);
  assert.equal(db.prepare('SELECT count(*) AS n FROM verification').get().n, 0);
  const sent = await submit(change, 'send', { email });
  assert.match(sent.html, /autocomplete="one-time-code"/);
  assert.doesNotMatch(sent.html, /role="alert"/);
  assert.equal(mail.length, 1);
});

test('a first send blocked by a shared quota keeps code entry without claiming delivery', async t => {
  const { visit, authorize, submit, db, mail } = fixture(t);
  db.prepare("INSERT INTO rateLimit(id,key,count,lastRequest) VALUES ('pilot-mail','pilot-mail',75,?)").run(Date.now());
  const blocked = await submit(await visit(authorize), 'send', { email });
  assert.match(blocked.html, /role="alert"/);
  assert.match(blocked.html, /autocomplete="one-time-code"/);
  assert.doesNotMatch(blocked.html, /Too many attempts|code sent to/);
  assert.equal(mail.length, 0);
});

test('a verification throttle keeps the email and drops the attempted code', async t => {
  const { visit, authorize, submit, mail, db } = fixture(t);
  const otp = await submit(await visit(authorize), 'existing', { email });
  const wrong = await submit(otp, 'verify', { email, code: '123456' });
  assert.match(wrong.html, /Check the code/);
  db.exec("UPDATE rateLimit SET count=15 WHERE key LIKE '%check-verification-otp%'");
  const limited = await submit(wrong, 'verify', { email, code: '123456' });
  assert.match(limited.html, /Too many attempts/);
  assert.match(limited.html, /autocomplete="one-time-code"/);
  assert.ok(limited.html.includes(email));
  assert.doesNotMatch(limited.html, /123456/);
  assert.equal(mail.length, 0);
});

test('email signup produces a single-use PKCE grant, with revocation by the registered app', async t => {
  const { db, env, client_id, approve, exchange } = fixture(t);
  const grant = await approve();
  const token = await exchange(grant);
  const account = db.prepare('SELECT id FROM user WHERE email = ? AND emailVerified = 1').get(email);
  const claims = await introspect(env, token);
  assert.equal(claims?.active, true);
  assert.equal(claims.issuer, origin);
  assert.equal(claims.subject, account.id);
  assert.equal(claims.email, email);
  assert.equal(claims.alias, 'Local reader');
  assert.equal(claims.scope, scope);
  assert.equal(claims.audience, 'https://community.dottape.dev');
  assert.equal(claims.client_id, client_id);
  assert.ok(claims.expires_at > Date.now() / 1000);
  assert.equal((await oauthExchange(env, 'revoke', { client_id, token }, ip))?.status, 200);
  assert.equal(await introspect(env, token), null);
});

test('the account owner can review and revoke an Android grant without exposing its bearer', async t => {
  const { env, client_id, approve, exchange, visit, submit } = fixture(t, 'android');
  const token = await exchange(await approve());
  const profile = await visit(base + '/profile');
  assert.match(profile.html, /Unstream Android/);
  assert.ok(!profile.html.includes(token));
  assert.equal((await submit(profile, 'revoke', { client_id, csrf: 'invalid' })).status, 403);
  assert.equal((await introspect(env, token))?.active, true);
  const updated = await submit(await visit(base + '/profile'), 'revoke', { client_id });
  assert.equal(updated.status, 200);
  assert.doesNotMatch(updated.html, /name="client_id" value="unstream-android"/);
  assert.equal(await introspect(env, token), null);
});

test('denial returns only the original state and an error, without issuing a grant', async t => {
  const { db, signup, submit } = fixture(t);
  const { callback } = await submit(await signup(), 'deny');
  assert.equal(callback?.get('error'), 'access_denied');
  assert.ok(!callback?.has('code'));
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM oauthAccessToken').get().n, 0);
});

test('replaying an exchanged authorization code cannot issue a second token', async t => {
  const { env, approve, exchange } = fixture(t);
  const grant = await approve();
  const token = await exchange(grant);
  assert.notEqual((await oauthExchange(env, 'token', grant, ip))?.status, 200);
  assert.equal(await introspect(env, token), null);
});

test('a different verifier cannot redeem an approved grant', async t => {
  const { db, env, approve } = fixture(t);
  const grant = await approve();
  const result = await oauthExchange(env, 'token', { ...grant, code_verifier: random() }, ip);
  assert.notEqual(result?.status, 200);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM oauthAccessToken').get().n, 0);
});

test('invalid clients, redirects, scopes, PKCE and cross-site form requests fail before sending mail', async t => {
  const { visit, submit, authorize, mail } = fixture(t);
  for (const patch of [{ client_id: 'unknown' }, { redirect_uri: 'https://other.invalid/' },
    { scope: 'offline_access' }, { scope: 'unstream:preferences' }, { scope: extended + ' unstream:preferences' },
    { resource: preferences }, { code_challenge_method: 'plain' }]) {
    const url = new URL(authorize);
    for (const [k, v] of Object.entries(patch)) url.searchParams.set(k, v);
    const result = await visit(url.href);
    assert.ok(result.status >= 400 || result.callback?.has('error'));
  }
  const login = await visit(authorize);
  assert.equal((await submit(login, 'send', { email, csrf: 'invalid' })).status, 403);
  assert.equal((await submit(await visit(authorize), 'send', { email }, 'https://other.invalid')).status, 403);
  assert.equal(mail.length, 0);
});

test('repeating an app revocation succeeds without restoring access', async t => {
  const { env, client_id, approve, exchange } = fixture(t);
  const token = await exchange(await approve());
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.equal((await oauthExchange(env, 'revoke', { client_id, token }, ip))?.status, 200);
    assert.equal(await introspect(env, token), null);
  }
});

function googleFixture(t) {
  const browser = fixture(t);
  const { env, submit, visit } = browser;
  Object.assign(env, { COMMUNITY_GOOGLE_LOGIN: 'true', GOOGLE_CLIENT_ID: 'web-google', GOOGLE_CLIENT_SECRET: random() });
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const kid = crypto.randomUUID();
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  let nonce;
  t.mock.method(globalThis, 'fetch', async url => {
    if (String(url) === 'https://www.googleapis.com/oauth2/v3/certs') {
      return Response.json({ keys: [{ ...publicKey.export({ format: 'jwk' }), alg: 'RS256', kid }] });
    }
    assert.equal(String(url), 'https://oauth2.googleapis.com/token');
    const iat = Math.floor(Date.now() / 1000);
    const input = encode({ alg: 'RS256', kid }) + '.' + encode({
      iss: google, aud: env.GOOGLE_CLIENT_ID, sub: 'google-subject', iat, exp: iat + 120,
      email, email_verified: true, nonce,
    });
    return Response.json({ access_token: 'synthetic', token_type: 'bearer', expires_in: 300,
      id_token: input + '.' + sign('sha256', Buffer.from(input), privateKey).toString('base64url') });
  });
  async function complete(page, intent) {
    const { provider } = await submit(page, intent + '-google');
    assert.equal(provider?.origin, google);
    assert.equal(provider.searchParams.get('client_id'), env.GOOGLE_CLIENT_ID);
    const callback = new URL(provider.searchParams.get('redirect_uri'));
    assert.equal(callback.href, origin + '/api/community/auth/callback/google');
    nonce = provider.searchParams.get('nonce') ?? undefined;
    callback.searchParams.set('state', provider.searchParams.get('state'));
    callback.searchParams.set('code', random());
    return visit(callback.href);
  }
  return { ...browser, complete };
}

test('Google login requires an existing link and explicit signup resumes the original app consent', async t => {
  const { db, env, visit, authorize, complete, approve, exchange } = googleFixture(t);
  const login = await complete(await visit(authorize), 'login');
  assert.equal(db.prepare('SELECT count(*) n FROM user').get().n, 0);
  assert.equal(login.status, 200);
  assert.match(login.html, /value="signup-google"/);
  const consent = await complete(login, 'signup');
  assert.match(consent.html, /value="allow"/);
  assert.equal(db.prepare('SELECT count(*) n FROM oauthAccessToken').get().n, 0);
  const account = db.prepare("SELECT userId FROM account WHERE providerId='google' AND accountId='google-subject'").get();
  const claims = await introspect(env, await exchange(await approve(consent)));
  assert.equal(claims?.subject, account.userId);
  assert.equal(claims.email, email);
});

test('matching Google email cannot merge accounts until the owner links from a fresh profile', async t => {
  const { db, env, visit, submit, authorize, signup, complete, approve, exchange, mail } = googleFixture(t);
  await signup();
  const { id } = db.prepare('SELECT id FROM user').get();
  const profile = base + '/profile';
  const signedOut = await submit(await visit(profile), 'logout');
  const duplicate = await complete(signedOut, 'signup');
  assert.equal(duplicate.status, 200);
  assert.match(duplicate.html, /value="send"/);
  assert.equal(db.prepare('SELECT count(*) n FROM account').get().n, 0);
  db.exec('UPDATE community_cooldowns SET sent = sent - 61');
  const check = await submit(duplicate, 'send', { email });
  const owner = await submit(check, 'verify', { email, code: mail.at(-1).code });
  const linked = await complete(owner, 'link');
  assert.match(linked.html, /Local reader/);
  assert.doesNotMatch(linked.html, /value="link-google"/);
  assert.equal(db.prepare("SELECT userId FROM account WHERE providerId='google' AND accountId='google-subject'").get().userId, id);
  await submit(linked, 'logout');
  const consent = await complete(await visit(authorize), 'login');
  const claims = await introspect(env, await exchange(await approve(consent)));
  assert.equal(claims?.subject, id);
  assert.equal(claims.alias, 'Local reader');
  assert.equal(db.prepare('SELECT count(*) n FROM user').get().n, 1);
});

test('linking from a stale profile requires reauthentication before leaving for Google', async t => {
  const { db, visit, signup, submit } = googleFixture(t);
  await signup();
  const profile = await visit(base + '/profile');
  db.exec('UPDATE session SET createdAt = createdAt - 601000');
  const login = await submit(profile, 'link-google');
  assert.equal(login.status, 200);
  assert.match(login.html, /value="send"/);
  assert.equal(db.prepare('SELECT count(*) n FROM account').get().n, 0);
});

test('preferences require explicit consent and return only the service-specific claims', async t => {
  const { db, env, client_id, signup, approve, exchange, visit, submit } = fixture(t, 'android', extended);
  const consent = await signup();
  assert.match(consent.html, /settings and onboarding progress/);
  const token = await exchange({ ...await approve(consent), resource: preferences });
  const community = await introspect(env, token);
  assert.equal(community.scope, scope);
  assert.equal(community.audience, 'https://community.dottape.dev');
  assert.deepEqual(await introspectPreferences(env, token), {
    active: true, issuer: 'https://auth.dottape.dev', subject: community.subject, audience: preferences,
    client_id, scope: 'unstream:preferences', expires_at: community.expires_at,
  });
  assert.equal(db.prepare('SELECT count(*) n FROM oauthConsent').get().n, 1);
  await submit(await visit(base + '/profile'), 'revoke', { client_id });
  assert.equal(await introspectPreferences(env, token), null);
  assert.equal(await introspect(env, token), null);
});

test('older sign-ins never gain preferences, and replacing consent cannot revive prior grants', async t => {
  const { db, env, authorize, visit, approve, exchange, signup } = fixture(t);
  const first = await signup();
  assert.doesNotMatch(first.html, /settings and onboarding progress/);
  const legacy = await exchange(await approve(first));
  assert.equal(await introspectPreferences(env, legacy), null);
  const migration = readFileSync(new URL('../apps/docs/community/oauth-preferences.sql', import.meta.url), 'utf8');
  const previous = db.prepare('SELECT * FROM oauthConsent').all();
  db.exec(migration);
  assert.deepEqual(db.prepare('SELECT * FROM oauthConsent').all(), previous);
  assert.equal(db.prepare('SELECT count(*) n FROM oauthClientResource').get().n, 4);
  const newer = new URL(authorize);
  newer.searchParams.set('scope', extended);
  const upgrade = async () => exchange({ ...await approve(await visit(newer.href)), resource: preferences });
  const token = await upgrade();
  assert.ok(await introspectPreferences(env, token));
  assert.equal(await introspectPreferences(env, legacy), null);
  assert.ok(await introspect(env, legacy));
  const downgrade = await visit(authorize);
  assert.doesNotMatch(downgrade.html, /settings and onboarding progress/);
  const oldApp = await exchange(await approve(downgrade));
  assert.ok(await introspect(env, oldApp));
  assert.equal(await introspectPreferences(env, oldApp), null);
  assert.equal(await introspectPreferences(env, token), null);
  assert.ok(await introspectPreferences(env, await upgrade()));
  assert.equal(await introspectPreferences(env, token), null);
});

test('the token endpoint refuses resource substitutions and cannot upgrade a legacy grant', async t => {
  const { env, approve } = fixture(t);
  const grant = await approve();
  for (const resource of ['https://other.invalid', '', [preferences], preferences]) {
    const result = await oauthExchange(env, 'token', { ...grant, resource }, ip);
    assert.equal(result.status, 400);
    assert.ok(!result.body.access_token);
  }
});

test('an extended code requires an explicit preferences resource at exchange', async t => {
  const { db, env, approve } = fixture(t, 'ios', extended);
  const result = await oauthExchange(env, 'token', await approve(), ip);
  assert.equal(result.status, 400);
  assert.ok(!result.body.access_token);
  assert.equal(db.prepare('SELECT count(*) n FROM oauthAccessToken').get().n, 0);
});

test('preferences consent is localized and the client can revoke access to both services', async t => {
  const { env, client_id, signup, submit, approve, exchange } = fixture(t, 'ios', extended);
  let page = await signup();
  for (const [lang, text] of [['it', 'configurazione iniziale'], ['fr', 'configuration initiale'],
    ['es', 'configuración inicial'], ['en', 'onboarding progress']]) {
    page = await submit(page, 'language', { lang });
    assert.ok(page.html.includes(text));
  }
  const token = await exchange({ ...await approve(page), resource: preferences });
  assert.equal((await oauthExchange(env, 'revoke', { client_id, token }, ip)).status, 200);
  assert.equal(await introspectPreferences(env, token), null);
  assert.equal(await introspect(env, token), null);
});

test('preferences require both audiences on the token and a matching live consent', async t => {
  const { db, env, approve, exchange } = fixture(t, 'ios', extended);
  const token = await exchange({ ...await approve(), resource: preferences });
  assert.ok(await introspectPreferences(env, token));
  for (const table of ['oauthConsent', 'oauthAccessToken']) {
    const { resources } = db.prepare('SELECT resources FROM ' + table).get();
    const update = db.prepare('UPDATE ' + table + ' SET resources = ?');
    for (const audience of JSON.parse(resources)) {
      update.run(JSON.stringify([audience]));
      assert.equal(await introspectPreferences(env, token), null);
    }
    update.run(resources);
    assert.ok(await introspectPreferences(env, token));
  }
  db.exec('UPDATE user SET emailVerified = 0');
  assert.equal(await introspectPreferences(env, token), null);
});
