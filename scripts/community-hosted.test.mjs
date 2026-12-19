import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import { communityDB } from './helpers/community-db.mjs';
import { hostedVerify, hostedRedeem } from '../apps/docs/community/hosted.mjs';
import worker from '../apps/docs/worker.mjs';

const email = 'reader@example.test';
const ip = '192.0.2.1';
const digest = value => createHash('sha256').update(value).digest('base64url');

async function fixture(t) {
  const { db, DB } = communityDB(t);
  for (const table of ['usernames', 'hosted']) {
    db.exec(readFileSync(new URL('../apps/docs/community/' + table + '.sql', import.meta.url), 'utf8'));
  }
  let code;
  const env = {
    DB, COMMUNITY_PILOT_RFC: '0006', COMMUNITY_BOARD: 'openheard', BETTER_AUTH_SECRET: crypto.randomUUID(),
    LOGIN_MAIL: { async sendLoginCode(to, otp) { assert.equal(to, email); code = otp; return true; } },
  };
  const origin = 'https://dottape.dev';
  const sent = await worker.fetch(new Request(origin + '/api/community/code', {
    method: 'POST', headers: { origin, 'content-type': 'application/json', 'cf-connecting-ip': ip },
    body: JSON.stringify({ email }),
  }), env);
  assert.equal(sent.status, 200);
  const verifier = randomBytes(32).toString('base64url');
  const challenge = digest(verifier);
  const verify = overrides => hostedVerify(env, { email, code, challenge, ip, ...overrides });
  const redeem = (code, proof = verifier) => hostedRedeem(env, { code, verifier: proof });
  const count = table => db.prepare('SELECT count(*) AS n FROM ' + table).get().n;
  return { db, env, verify, redeem, count, code, challenge };
}

test('hosted sign-in only requests an alias after proof and issues one bound grant without a session', async t => {
  const { db, verify, redeem, count, code: otp, challenge } = await fixture(t);
  assert.deepEqual(await verify({ code: otp === '111111' ? '222222' : '111111' }), { error: 400 });
  assert.deepEqual(await verify(), { needsAlias: true });
  for (const table of ['user', 'session', 'community_hosted_grants']) assert.equal(count(table), 0);
  const before = Date.now();
  const { code } = await verify({ alias: 'New Reader' });
  assert.match(code, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(count('session'), 0);
  const grant = db.prepare('SELECT * FROM community_hosted_grants').get();
  assert.equal(grant.digest, digest(code));
  assert.equal(grant.challenge, challenge);
  assert.ok(grant.expires >= before + 90_000 && grant.expires <= Date.now() + 90_000);
  assert.deepEqual(await verify({ alias: 'New Reader' }), { error: 400 });
  assert.equal(await redeem(code, 'x'.repeat(43)), null);
  const results = await Promise.all([redeem(code), redeem(code)]);
  assert.deepEqual(results.filter(Boolean), [{
    issuer: 'https://dottape.dev', subject: grant.subject, email, alias: 'New Reader', username: null,
  }]);
  assert.equal(await redeem(code), null);
  assert.equal(count('community_hosted_grants'), 0);
});

test('hosted sign-in recognizes the existing subject and reads the current reserved name', async t => {
  const { db, verify, redeem, count } = await fixture(t);
  db.prepare('INSERT INTO user(id,name,email,emailVerified,createdAt,updatedAt) VALUES (?,?,?,1,?,?)')
    .run('existing', 'Original Reader', email, Date.now(), Date.now());
  const { code } = await verify({ ip: '2001:db8::1', cookie: 'not-an-issuer-session' });
  assert.equal(count('session'), 0);
  db.prepare('INSERT INTO community_usernames(account_id, username, claimed_at) VALUES (?,?,?)')
    .run('existing', 'reader', Date.now());
  assert.deepEqual(await redeem(code), {
    issuer: 'https://dottape.dev', subject: 'existing', email, alias: 'Original Reader', username: 'reader',
  });
});

test('hosted grants reject malformed requests, expired grants and unverified subjects', async t => {
  const { db, verify, redeem, count } = await fixture(t);
  for (const input of [{ ip: '192.0.2.1, 127.0.0.1' }, { ip: '999.999.999.999' }, { challenge: 'bad' }]) {
    assert.deepEqual(await verify(input), { error: 400 });
  }
  const { code } = await verify({ alias: 'Reader' });
  assert.equal(count('session'), 0);
  db.exec('UPDATE community_hosted_grants SET expires = 0');
  assert.equal(await redeem(code), null);
  db.exec('UPDATE community_hosted_grants SET expires = 9000000000000; UPDATE user SET emailVerified = 0');
  assert.equal(await redeem(code), null);
  assert.equal(count('community_hosted_grants'), 0);
});
