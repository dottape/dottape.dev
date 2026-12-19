import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { communityDB } from './helpers/community-db.mjs';
import { hostedRedeem } from '../apps/docs/community/hosted.mjs';
import { passkeyRequest } from '../apps/docs/community/passkeys.mjs';
import worker from '../apps/docs/worker.mjs';

const origin = 'https://dottape.dev';
const base = origin + '/api/community/';
const hash = data => createHash('sha256').update(data).digest();

// Local ES256 authenticator with a discoverable credential and "none" attestation.
// Exercise the actual Better Auth verifier and D1 adapter without a browser or hardware.
function authenticator(options) {
  assert.equal(options.rp.id, 'dottape.dev');
  assert.equal(options.authenticatorSelection.userVerification, 'required');
  assert.equal(options.authenticatorSelection.residentKey, 'required');
  assert.ok(options.pubKeyCredParams.some(param => param.alg === -7));
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const { x, y } = publicKey.export({ format: 'jwk' });
  const credential = randomBytes(32);
  const id = credential.toString('base64url');
  const rp = hash(options.rp.id);
  const clientData = (type, challenge, site = origin) => Buffer.from(JSON.stringify({ type, challenge, origin: site, crossOrigin: false }));
  const response = fields => ({ type: 'public-key', id, rawId: id, clientExtensionResults: {}, response: fields });
  // CBOR COSE_Key {1: EC2, 3: ES256, -1: P-256, -2: x, -3: y}.
  const cose = Buffer.concat([
    Buffer.from('a5010203262001215820', 'hex'), Buffer.from(x, 'base64url'),
    Buffer.from('225820', 'hex'), Buffer.from(y, 'base64url'),
  ]);
  const data = Buffer.concat([
    rp, Buffer.from([0x45]), Buffer.alloc(4 + 16), Buffer.from([0, credential.length]), credential, cose,
  ]);
  // CBOR {fmt: "none", attStmt: {}, authData: <bytes>}.
  const attestation = Buffer.concat([
    Buffer.from('a363666d74646e6f6e656761747453746d74a068617574684461746158', 'hex'),
    Buffer.from([data.length]), data,
  ]);
  let counter = 0;
  return {
    registration: response({
      clientDataJSON: clientData('webauthn.create', options.challenge).toString('base64url'),
      attestationObject: attestation.toString('base64url'), transports: ['internal'],
    }),
    assertion(request, site = origin) {
      assert.equal(request.rpId, options.rp.id);
      assert.equal(request.userVerification, 'required');
      const client = clientData('webauthn.get', request.challenge, site);
      const count = Buffer.alloc(4);
      count.writeUInt32BE(++counter);
      const authData = Buffer.concat([rp, Buffer.from([0x05]), count]);
      return response({
        authenticatorData: authData.toString('base64url'), clientDataJSON: client.toString('base64url'),
        signature: sign('sha256', Buffer.concat([authData, hash(client)]), privateKey).toString('base64url'),
        userHandle: options.user.id,
      });
    },
  };
}

function fixture(t) {
  const { DB, db } = communityDB(t);
  for (const migration of ['passkeys', 'usernames', 'hosted']) {
    db.exec(readFileSync(new URL('../apps/docs/community/' + migration + '.sql', import.meta.url), 'utf8'));
  }
  const mail = new Map();
  const env = {
    DB, BETTER_AUTH_SECRET: crypto.randomUUID(), COMMUNITY_PILOT_RFC: '0006',
    LOGIN_MAIL: { async sendLoginCode(email, otp) { mail.set(email, otp); return true; } },
  };
  function browser() {
    const jar = new Map();
    async function send(path, body) {
      const cookie = [...jar].map(([key, value]) => key + '=' + value).join('; ');
      const result = await worker.fetch(new Request(base + path, {
        method: body ? 'POST' : 'GET',
        headers: { origin, cookie, 'cf-connecting-ip': '192.0.2.14', 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }), env);
      for (const header of result.headers.getSetCookie()) {
        const pair = header.split(';')[0];
        const index = pair.indexOf('=');
        const key = pair.slice(0, index);
        if (/;\s*max-age=0(?:;|$)/i.test(header)) jar.delete(key);
        else jar.set(key, pair.slice(index + 1));
      }
      return result;
    }
    async function post(action, body = {}) {
      const result = await send('passkey/' + action, body);
      assert.equal(result.status, 200, action + ' returned ' + result.status);
      return result.json();
    }
    async function join(email) {
      assert.equal((await send('code?rfc=0006', { email })).status, 200);
      assert.equal((await send('verify?rfc=0006', { email, code: mail.get(email), alias: 'Local reader' })).status, 200);
    }
    return { send, post, join };
  }
  return { browser, db, env };
}

test('a passkey signs into the same verified account and stops working after deletion', async t => {
  const { browser } = fixture(t);
  const owner = browser();
  await owner.join('reader@example.test');
  const identity = await (await owner.send('identity')).json();
  assert.ok(identity.subject);
  const key = authenticator(await owner.post('register-options'));
  await owner.post('register', { name: 'Laptop', response: key.registration });
  const { passkeys, fresh } = await owner.post('list');
  assert.equal(fresh, true);
  assert.equal(passkeys.length, 1);
  const [{ id, name }] = passkeys;
  assert.equal(name, 'Laptop');
  assert.deepEqual(Object.keys(passkeys[0]).sort(), ['createdAt', 'id', 'name']);

  const other = browser();
  await other.join('other@example.test');
  assert.deepEqual((await other.post('list')).passkeys, []);
  for (const action of ['rename', 'delete']) {
    const fields = action === 'rename' ? { id, name: 'Other' } : { id };
    assert.equal((await other.send('passkey/' + action, fields)).ok, false);
  }
  assert.deepEqual((await owner.post('list')).passkeys, passkeys);

  const returning = browser();
  const response = key.assertion(await returning.post('authenticate-options'));
  assert.deepEqual(await returning.post('authenticate', { response }), { ok: true });
  assert.deepEqual(await (await returning.send('identity')).json(), identity);
  await returning.post('rename', { id, name: 'Phone' });
  assert.equal((await owner.post('list')).passkeys[0].name, 'Phone');
  await returning.post('delete', { id });
  assert.deepEqual((await owner.post('list')).passkeys, []);
  const after = browser();
  const assertion = key.assertion(await after.post('authenticate-options'));
  assert.equal((await after.send('passkey/authenticate', { response: assertion })).ok, false);
  assert.equal((await after.send('identity')).status, 401);
});

test('passkey management requires a recent verified session', async t => {
  const { browser, db } = fixture(t);
  const owner = browser();
  await owner.join('reader@example.test');
  db.prepare('UPDATE session SET createdAt = ?').run(new Date(Date.now() - 660_000).toISOString());
  assert.equal((await owner.post('list')).fresh, false);
  assert.equal((await owner.send('passkey/register-options', {})).status, 401);
});

test('Community can use the same passkey for a single bound grant without receiving a session', async t => {
  const { browser, db, env } = fixture(t);
  const owner = browser();
  await owner.join('reader@example.test');
  const identity = await (await owner.send('identity')).json();
  const key = authenticator(await owner.post('register-options'));
  await owner.post('register', { name: 'Phone', response: key.registration });
  const sessions = () => db.prepare('SELECT count(*) AS n FROM session').get().n;
  const before = sessions();
  const hosted = 'https://auth.dottape.dev';
  const verifier = randomBytes(32).toString('base64url');
  const challenge = hash(verifier).toString('base64url');
  function send(action, fields = {}, cookie = '', site = hosted) {
    return passkeyRequest(new Request(hosted + '/api/passkey/' + action, {
      method: 'POST',
      headers: { origin: site, cookie, 'cf-connecting-ip': '192.0.2.14', 'content-type': 'application/json' },
      body: JSON.stringify({ challenge, ...fields }),
    }), env, true);
  }
  assert.equal((await send('authenticate-options', {}, '', origin)).status, 403);
  assert.equal((await send('register-options')).status, 404);
  async function begin(site) {
    const options = await send('authenticate-options');
    assert.equal(options.status, 200);
    const cookies = options.headers.getSetCookie();
    assert.equal(cookies.length, 1);
    assert.doesNotMatch(cookies[0], /session_token/);
    const response = key.assertion(await options.json(), site);
    return () => send('authenticate', { response }, cookies[0].split(';')[0]);
  }
  const wrongOrigin = await begin(origin);
  assert.equal((await wrongOrigin()).ok, false);
  const finish = await begin(hosted);
  const result = await finish();
  assert.equal(result.status, 200);
  assert.deepEqual(result.headers.getSetCookie(), []);
  const grant = await result.json();
  assert.deepEqual(Object.keys(grant), ['code']);
  assert.match(grant.code, /^[\w-]{43}$/);
  assert.equal((await finish()).ok, false);
  assert.equal(sessions(), before);
  assert.equal(await hostedRedeem(env, { ...grant, verifier: randomBytes(32).toString('base64url') }), null);
  const redeemed = await hostedRedeem(env, { ...grant, verifier });
  assert.equal(redeemed.subject, identity.subject);
  assert.equal(await hostedRedeem(env, { ...grant, verifier }), null);
});
