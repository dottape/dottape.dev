import assert from 'node:assert/strict';
import test from 'node:test';
import { auth, currentUser } from '../apps/docs/community/auth.mjs';
import { community } from '../apps/docs/community/index.mjs';
import { communityDB } from './helpers/community-db.mjs';

const email = 'reader@example.test';
const alias = 'Écho 42';
const origin = 'https://dottape.dev';
const request = (cookie = '', ip = '192.0.2.1') => new Request(origin + '/api/community/', {
  method: 'POST', headers: { cookie, origin, 'CF-Connecting-IP': ip, 'Content-Type': 'application/json' },
});
const sessionCookie = response => response.headers.getSetCookie().find(value =>
  value.startsWith('__Secure-dottape.session_token='));

function fixture(t) {
  const { db, DB } = communityDB(t);
  const mail = [];
  const env = {
    DB, BETTER_AUTH_SECRET: crypto.randomUUID(), MAIL_FROM: 'login@example.test',
    MAILER: { async send(message) { mail.push(message); } },
  };
  return {
    env, db, mail,
    send: (address = email, ip) => auth('code', request('', ip), env, { email: address }),
    code: () => mail.at(-1).text.match(/\b\d{6}\b/)[0],
    verify: (code, name = alias) => auth('verify', request(), env, { email, alias: name, code }),
  };
}

test('a verified identity exposes a stable subject only to the same origin and expires on logout', async t => {
  const { env, send, verify, code } = fixture(t);
  const identity = (cookie = '', source = origin) => community(new Request(origin + '/api/community/identity', {
    headers: { cookie, origin: source },
  }), env);
  assert.equal((await identity()).status, 401);
  await send();
  const cookie = sessionCookie(await verify(code())).split(';')[0];
  assert.equal((await identity(cookie, 'https://other.example')).status, 403);
  const response = await identity(cookie);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  const user = await currentUser(request(cookie), env);
  assert.deepEqual(await response.json(), { issuer: origin, subject: user.id, alias });
  await auth('logout', request(cookie), env, {});
  assert.equal((await identity(cookie)).status, 401);
});

test('a private login service alone enables the pilot and accepts the code', async t => {
  const { env, send, verify } = fixture(t);
  delete env.MAILER;
  delete env.MAIL_FROM;
  env.COMMUNITY_PILOT_RFC = '0006';
  let args;
  env.LOGIN_MAIL = { async sendLoginCode(...values) { args = values; return true; } };
  const thread = await community(new Request(origin + '/api/community/thread?rfc=0006'), env);
  assert.equal((await thread.json()).enabled, true);
  assert.deepEqual(await (await send()).json(), { ok: true });
  assert.equal(args.length, 2);
  assert.equal(args[0], email);
  assert.match(args[1], /^\d{6}$/);
  assert.equal((await verify(args[1])).status, 200);
});

for (const outcome of [false, 'true', undefined, new Error('RPC failed')]) {
  test('unconfirmed RPC invalidates the OTP without a second send on ' + String(outcome), async t => {
    const { env, send, verify, mail } = fixture(t);
    let otp;
    env.LOGIN_MAIL = { async sendLoginCode(address, code) {
      otp = code;
      if (outcome instanceof Error) throw outcome;
      return outcome;
    } };
    const failed = await send();
    assert.equal(failed.status, 503);
    assert.deepEqual(await failed.json(), { error: 'unavailable' });
    assert.equal(mail.length, 0);
    assert.match(otp, /^\d{6}$/);
    assert.equal((await verify(otp)).status, 400);
  });
}

test('Better Auth stores the verified email privately and only exposes a stable pseudonym', async t => {
  const { db, env, mail, send, verify, code } = fixture(t);
  const sent = await send('  READER@example.test ');
  assert.deepEqual(await sent.json(), { ok: true });
  assert.equal(mail[0].to, email);
  assert.equal(mail[0].from, env.MAIL_FROM);
  const verification = db.prepare('SELECT value FROM verification').get();
  assert.notEqual(verification.value.split(':')[0], code());
  const signedIn = await verify(code());
  assert.deepEqual(await signedIn.json(), { ok: true });
  const header = sessionCookie(signedIn);
  for (const flag of ['Path=/', 'HttpOnly', 'Secure', 'SameSite=Lax']) {
    assert.ok(header.split('; ').includes(flag), flag);
  }
  const cookie = header.split(';')[0];
  const browser = request('other=123; ' + cookie + '; another=456');
  const user = await currentUser(browser, env);
  assert.ok(user.id);
  assert.deepEqual(user, { id: user.id, alias, moderator: false, github: false, githubLinked: false, walletLinked: false });
  assert.equal(db.prepare('SELECT email FROM user WHERE emailVerified = 1').get().email, email);
  assert.equal(await currentUser(request(), env), null);
  assert.equal(await currentUser(request(cookie + 'tampered'), env), null);
  env.MODERATOR_EMAIL = email;
  assert.equal((await currentUser(browser, env)).moderator, true);
  env.MODERATOR_EMAIL = 'other@example.test';
  assert.equal((await currentUser(browser, env)).moderator, false);

  db.exec('UPDATE community_cooldowns SET sent = 0');
  assert.equal((await send()).status, 200);
  const second = await verify(code(), 'Changed');
  const secondCookie = sessionCookie(second).split(';')[0];
  assert.notEqual(secondCookie, cookie);
  assert.deepEqual(await currentUser(request(secondCookie), env), user);
  const logout = await auth('logout', browser, env, {});
  assert.match(sessionCookie(logout), /Max-Age=0/);
  assert.equal(await currentUser(browser, env), null);
  assert.deepEqual(await currentUser(request(secondCookie), env), user);
  db.exec("UPDATE session SET expiresAt = '2000-01-01T00:00:00.000Z'");
  assert.equal(await currentUser(request(secondCookie), env), null);
});

test('one code can create at most one session, even during concurrent verification', async t => {
  const { send, verify, code, db } = fixture(t);
  await send();
  const results = await Promise.all([verify(code()), verify(code())]);
  assert.deepEqual(results.map(result => result.status).sort(), [200, 400]);
  assert.equal(db.prepare('SELECT count(*) AS count FROM session').get().count, 1);
});

test('expired challenges and exhausted guesses never create accounts', async t => {
  const { send, verify, code, db } = fixture(t);
  await send();
  const wrong = code() === '000000' ? '000001' : '000000';
  for (let i = 0; i < 5; i++) assert.equal((await verify(wrong)).status, 400);
  assert.equal((await verify(code())).status, 400);
  db.exec('UPDATE community_cooldowns SET sent = 0');
  assert.equal((await send()).status, 200);
  db.exec("UPDATE verification SET expiresAt = '2000-01-01T00:00:00.000Z'");
  assert.equal((await verify(code())).status, 400);
  assert.equal(db.prepare('SELECT count(*) AS count FROM user').get().count, 0);
});

test('concurrent sends to one recipient share a cooldown across networks', async t => {
  const { send, mail } = fixture(t);
  const responses = await Promise.all([send(), send(email.toUpperCase(), '192.0.2.2')]);
  assert.deepEqual(responses.map(response => response.status).sort(), [200, 429]);
  assert.deepEqual(await responses.find(response => response.status === 429).json(), { error: 'rate_limited' });
  assert.equal(mail.length, 1);
});

test('Better Auth limits sign-in emails from one network independently of other networks', async t => {
  const { send, mail } = fixture(t);
  for (let i = 0; i < 10; i++) assert.equal((await send('reader' + i + '@example.test')).status, 200);
  assert.equal((await send('blocked@example.test')).status, 429);
  assert.equal(mail.length, 10);
  assert.equal((await send('allowed@example.test', '192.0.2.2')).status, 200);
});

test('invalid input and failed email delivery never create usable challenges', async t => {
  const { env, send, verify, code, mail } = fixture(t);
  for (const address of ['no-domain', 'test@example.test\nBcc: other@example.test', 'a@a..test', null]) {
    assert.equal((await send(address)).status, 400);
  }
  assert.equal(mail.length, 0);
  assert.equal((await verify('123456')).status, 400);
  for (const name of ['', 'a', 'user@example.test', '<script>', 'x'.repeat(33)]) {
    assert.deepEqual(await (await verify('123456', name)).json(), { error: 'invalid_alias' });
  }
  env.MAILER.send = async message => { mail.push(message); throw new Error('test delivery failed'); };
  const failed = await send();
  assert.equal(failed.status, 503);
  assert.deepEqual(await failed.json(), { error: 'unavailable' });
  assert.equal((await verify(code())).status, 400);
  assert.equal((await send()).status, 429);
  assert.equal(await currentUser(request(), {}), null);
});
