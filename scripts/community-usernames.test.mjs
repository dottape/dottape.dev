import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { communityDB } from './helpers/community-db.mjs';
import worker from '../apps/docs/worker.mjs';

const schema = readFileSync(new URL('../apps/docs/community/usernames.sql', import.meta.url), 'utf8');
const origin = 'https://dottape.dev';
const empty = { roles: [], contactEmail: '', contactUrl: '' };
const anonymous = { ready: true, signedIn: false, username: null };

function fixture(t) {
  const { db, DB } = communityDB(t);
  db.exec(schema);
  const codes = new Map();
  const env = {
    DB, BETTER_AUTH_SECRET: crypto.randomUUID(), COMMUNITY_PILOT_RFC: '0006', COMMUNITY_BOARD: 'openheard',
    LOGIN_MAIL: { async sendLoginCode(email, code) { codes.set(email, code); return true; } },
  };
  async function send(action, cookie = '', data, headers = {}) {
    const response = await worker.fetch(new Request(origin + '/api/community/' + action, {
      method: data === undefined ? 'GET' : 'POST',
      headers: { origin, cookie, 'cf-connecting-ip': '192.0.2.7', 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(data),
    }), env);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
    assert.equal(response.headers.get('X-Robots-Tag'), 'noindex, nofollow');
    return { status: response.status, body: await response.json(),
      cookie: response.headers.getSetCookie().find(c => c.startsWith('__Secure-dottape.session_token='))?.split(';')[0] };
  }
  async function login(alias) {
    const email = alias.toLowerCase() + '@example.test';
    assert.equal((await send('code?rfc=0006', '', { email })).status, 200);
    const result = await send('verify?rfc=0006', '', { email, alias, code: codes.get(email) });
    assert.equal(result.status, 200);
    assert.ok(result.cookie);
    return result.cookie;
  }
  return { db, env, login, send, claim: (cookie, username) => send('username', cookie, { username }) };
}

function fails(result, status, error) {
  assert.equal(result.status, status);
  assert.deepEqual(result.body, { error });
}

test('username · only the verified account sees its own handle, independent of posting settings', async t => {
  const { db, env, send, login, claim } = fixture(t);
  assert.deepEqual((await send('username')).body, anonymous);
  fails(await claim('', 'mira'), 401, 'unauthorized');
  const cookie = await login('Mira');
  assert.deepEqual((await send('username', cookie)).body, { ready: true, signedIn: true, username: null });
  delete env.COMMUNITY_PILOT_RFC;
  const first = await send('username', cookie, { username: ' @MiRa_42 ', account_id: 'other' });
  assert.equal(first.status, 200);
  assert.deepEqual(first.body, { username: 'mira_42', profile: empty });
  db.exec(schema);
  const row = db.prepare('SELECT * FROM community_usernames').get();
  assert.equal(row.account_id, db.prepare('SELECT id FROM user').get().id);
  assert.equal(db.prepare('SELECT name FROM user').get().name, 'Mira');
  assert.deepEqual((await claim(cookie, 'MIRA_42')).body, first.body);
  fails(await claim(cookie, 'other'), 409, 'already_claimed');
  assert.deepEqual(db.prepare('SELECT * FROM community_usernames').get(), row);
  assert.deepEqual((await send('username?username=mira_42')).body, anonymous);
  assert.deepEqual((await send('username', cookie)).body, { ready: true, signedIn: true, username: 'mira_42', profile: empty });
  env.COMMUNITY_PILOT_RFC = '0006';
  assert.equal((await send('logout?rfc=0006', cookie, {})).status, 200);
  fails(await claim(cookie, 'mira_42'), 401, 'unauthorized');
  assert.deepEqual((await send('username', cookie)).body, anonymous);
});

test('username · competing verified accounts and competing choices resolve once', async t => {
  const { db, login, claim } = fixture(t);
  const a = await login('Alex'), b = await login('Bea');
  const attempts = await Promise.all([claim(a, '@Mix'), claim(b, 'mIX')]);
  const winner = attempts.findIndex(r => r.status === 200);
  assert.notEqual(winner, -1);
  fails(attempts[1 - winner], 409, 'username_taken');
  const other = [a, b][1 - winner];
  const choices = await Promise.all([claim(other, 'z'.repeat(24)), claim(other, 'second')]);
  assert.equal(choices.filter(r => r.status === 200).length, 1);
  fails(choices.find(r => r.status !== 200), 409, 'already_claimed');
  assert.equal(db.prepare('SELECT count(*) AS n FROM community_usernames').get().n, 2);
});

test('username · reject cross-origin requests, unsupported bodies, reserved and malformed names', async t => {
  const { db, send, login, claim } = fixture(t);
  const cookie = await login('Reader');
  for (const data of [undefined, { username: 'valid' }]) {
    fails(await send('username', cookie, data, { origin: 'https://elsewhere.test' }), 403, 'origin');
  }
  fails(await send('username', cookie, {}, { 'Content-Type': 'text/plain' }), 415, 'content_type');
  for (const name of ['', 'ab', '@12a', '_abc', '@@abc', 'a b', 'a.b', 'a-b', 'test@example.test',
    'Àbc', 'Kelvin', 'A'.repeat(25), 'a'.repeat(17000), null, 123, ['a']]) {
    fails(await claim(cookie, name), 400, 'invalid_username');
  }
  for (const name of ['@Admin', 'support', 'Dot_Tape', 'Unstream', 'openheard', 'ProductHunt', 'official', 'team', 'studio']) {
    fails(await claim(cookie, name), 409, 'reserved_username');
  }
  assert.equal(db.prepare('SELECT count(*) AS n FROM community_usernames').get().n, 0);
});

test('username · wallet linkage cannot replace a verified email, and unavailable storage fails closed', async t => {
  const { db, env, login, claim, send } = fixture(t);
  const cookie = await login('User');
  env.COMMUNITY_WALLET_LOGIN = 'true';
  db.exec(`UPDATE user SET emailVerified = 0;
    INSERT INTO walletAddress (id, userId, address, chainId, isPrimary, createdAt)
    SELECT 'wallet', id, '0x0000000000000000000000000000000000000000', 84532, 1, CURRENT_TIMESTAMP FROM user`);
  fails(await claim(cookie, 'listener'), 401, 'unauthorized');
  assert.deepEqual((await send('username', cookie)).body, anonymous);
  db.exec('UPDATE user SET emailVerified = 1; DROP TABLE community_usernames');
  for (const key of [null, 'DB', 'BETTER_AUTH_SECRET']) {
    const previous = env[key];
    if (key) delete env[key];
    assert.deepEqual((await send('username', cookie)).body, { ...anonymous, ready: false });
    fails(await claim(cookie, 'listener'), 503, 'unavailable');
    if (key) env[key] = previous;
  }
});

test('private profile · one-time reservation, owner-only replacement and clearing', async t => {
  const { login, send, claim, db } = fixture(t);
  const a = await login('Anna'), b = await login('Bob');
  const profile = { roles: ['artist', 'node_operator'], contactEmail: 'booking+test@example.test',
    contactUrl: 'https://artist.example.test/music?lang=fr' };
  const path = 'username/profile';
  fails(await send(path, '', profile), 401, 'unauthorized');
  fails(await send(path, b, profile), 409, 'username_required');
  assert.equal((await send(path, a)).status, 405);
  const saved = await send('username', a, { username: 'Anna', profile });
  assert.deepEqual(saved.body, { username: 'anna', profile });
  assert.deepEqual((await claim(a, 'anna')).body, saved.body);
  assert.deepEqual((await send('username', a, { username: 'anna', profile: {} })).body, saved.body);
  assert.deepEqual((await send('username?username=anna')).body, anonymous);
  assert.deepEqual((await send('username?username=anna', b)).body, { ...anonymous, signedIn: true });
  fails(await claim(b, 'anna'), 409, 'username_taken');
  assert.deepEqual((await claim(b, 'bob')).body, { username: 'bob', profile: empty });
  fails(await send(path, b, { ...profile, username: 'anna' }), 400, 'invalid_profile');
  fails(await send(path, a, {}, { origin: 'https://elsewhere.test' }), 403, 'origin');
  assert.deepEqual((await send('username', a)).body, { ready: true, signedIn: true, ...saved.body });
  const changed = { ...empty, roles: ['listener','creator','curator','label','designer','developer','other'] };
  assert.deepEqual((await send(path, a, { roles: changed.roles })).body, { profile: changed });
  assert.deepEqual((await claim(a, 'anna')).body.profile, changed);
  assert.deepEqual((await send(path, a, {})).body, { profile: empty });
  assert.deepEqual((await send('username', a)).body.profile, empty);
  assert.equal(db.prepare("SELECT email FROM user WHERE name = 'Anna'").get().email, 'anna@example.test');
  assert.equal(db.prepare("SELECT count(*) AS n FROM community_usernames WHERE roles='[]' AND contact_email='' AND contact_url=''").get().n, 2);
});

test('private profile · invalid data never reserves a handle or partially updates the owner', async t => {
  const { login, send } = fixture(t);
  const cookie = await login('Indie');
  const invalid = [
    null, [], 'artist', { roles: ['admin'] }, { roles: ['artist', 'artist'] }, { roles: 'listener' },
    { roles: [null] }, { public: true }, { contactEmail: null }, { contactUrl: 12 },
    ...['mail', 'A <a@example.org>', 'a..b@example.org', 'a@bad-.org', 'a@b.c@d', 'a@b.c\ncc:a@example.org',
      'a'.repeat(64) + '@' + ('b'.repeat(63) + '.').repeat(3) + 'com'].map(contactEmail => ({ contactEmail })),
    ...['http://a.test', '//a.test', 'https:a.test', 'https:///a.test', 'https://@a.test', 'https://u:p@a.test',
      'javascript:alert(1)', 'https://a.test/<script>', 'https://a.test/a b', 'https://a.test/' + 'a'.repeat(386)]
      .map(contactUrl => ({ contactUrl })),
  ];
  for (const profile of invalid) {
    fails(await send('username', cookie, { username: 'indie', profile }), 400, 'invalid_profile');
  }
  assert.deepEqual((await send('username', cookie)).body, { ...anonymous, signedIn: true });
  const profile = { ...empty, roles: ['artist'], contactUrl: 'https://a.test/' + 'a'.repeat(385) };
  assert.deepEqual((await send('username', cookie, { username: 'indie', profile })).body.profile, profile);
  for (const changes of invalid.slice(3)) {
    fails(await send('username/profile', cookie, changes), 400, 'invalid_profile');
  }
  assert.deepEqual((await send('username', cookie)).body.profile, profile);
});
