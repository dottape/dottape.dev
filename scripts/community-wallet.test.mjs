import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { communityDB } from './helpers/community-db.mjs';
import worker from '../apps/docs/worker.mjs';

const { generatePrivateKey, privateKeyToAccount } =
  createRequire(new URL('../apps/docs/package.json', import.meta.url))('viem/accounts');
const wallet = () => privateKeyToAccount(generatePrivateKey());
const origin = 'https://dottape.dev';
const chainId = 84532;

function fixture(t) {
  const { db, DB } = communityDB(t);
  let code;
  const env = {
    DB, BETTER_AUTH_SECRET: crypto.randomUUID(), MODERATOR_EMAIL: 'mod@example.test',
    COMMUNITY_WALLET_LOGIN: 'true',
    MAIL_FROM: 'login@example.test', MAILER: { send(message) { code = message.text.match(/\d{6}/)[0]; } },
    GITHUB_TOKEN: 'test', GITHUB_DISCUSSION_ID: 'test-id', OPENAI_API_KEY: 'test',
  };
  t.mock.method(globalThis, 'fetch', () => assert.fail('Wallet login must work without network calls'));

  function browser() {
    const cookies = new Map();
    async function send(path, data) {
      const response = await worker.fetch(new Request(origin + '/api/community/' + path, {
        method: data ? 'POST' : 'GET', body: JSON.stringify(data),
        headers: { origin, 'Content-Type': 'application/json', 'cf-connecting-ip': '192.0.2.1',
          cookie: [...cookies].map(([key, value]) => key + '=' + value).join('; ') },
      }), env);
      for (const header of response.headers.getSetCookie()) {
        const [name, value] = header.split(';')[0].split('=');
        cookies.set(name, value);
      }
      return response;
    }

    async function challenge(account, intent = 'login') {
      const result = await send('wallet-challenge', { address: account.address, chainId, intent });
      assert.equal(result.status, 200);
      const { ok, message } = await result.json();
      assert.equal(ok, true);
      assert.match(message, /dottape\.dev/);
      assert.match(message, /Chain ID: 84532\b/);
      assert.ok(message.toLowerCase().includes(account.address.toLowerCase()));
      return message;
    }

    async function verify(account, message, intent = 'login') {
      const signature = await account.signMessage({ message });
      return send('wallet-verify', { message, signature, intent });
    }

    const user = async () => (await (await send('thread')).json()).user;
    async function emailLogin(email, alias) {
      assert.equal((await send('code', { email })).status, 200);
      assert.equal((await send('verify', { email, alias, code })).status, 200);
      return user();
    }
    return { send, challenge, verify, user, emailLogin };
  }
  return { db, browser, env };
}

test('wallet · disabled by default, including linking and previously issued challenges', async t => {
  const { db, browser, env } = fixture(t);
  const guest = browser();
  const signedIn = browser();
  const emailUser = await signedIn.emailLogin('reader@example.test', 'Echo');
  const account = wallet();
  const login = await guest.challenge(account);
  const link = await signedIn.challenge(account, 'link');
  delete env.COMMUNITY_WALLET_LOGIN;
  for (const [client, intent, message] of [[guest, 'login', login], [signedIn, 'link', link]]) {
    const state = await (await client.send('thread')).json();
    assert.equal(state.enabled, true);
    assert.equal(state.walletLogin, false);
    assert.equal((await client.send('wallet-challenge', { address: account.address, chainId, intent })).status, 404);
    assert.equal((await client.verify(account, message, intent)).status, 404);
  }
  assert.equal(await guest.user(), null);
  assert.equal((await signedIn.user()).id, emailUser.id);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM walletAddress').get().n, 0);
});

function denied(response) {
  assert.ok([400, 401, 403, 409].includes(response.status), 'unexpected rejection status ' + response.status);
  assert.ok(!response.headers.getSetCookie().some(header => header.startsWith('__Secure-dottape.session_token=')));
}

test('wallet · only an intact, supported challenge signed by the specified account may start a session', async t => {
  const { db, browser } = fixture(t);
  const client = browser();
  const account = wallet();
  denied(await client.send('wallet-challenge', { address: account.address, chainId: 999999, intent: 'login' }));
  const message = await client.challenge(account);
  denied(await client.verify(account, message.replace('dottape.dev', 'other.example')));
  denied(await client.verify(wallet(), await client.challenge(account)));
  assert.equal(await client.user(), null);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM user').get().n, 0);
});

test('wallet · a one-use login creates a pseudonymous Better Auth session without exposing an address', async t => {
  const { browser } = fixture(t);
  const client = browser();
  const account = wallet();
  const message = await client.challenge(account);
  const response = await client.verify(account, message);
  assert.equal(response.status, 200);
  assert.ok(response.headers.getSetCookie().some(header => header.startsWith('__Secure-dottape.session_token=')));
  const user = await client.user();
  assert.ok(user?.id && user.alias);
  assert.match(user.alias, /^Listener-/);
  assert.equal(user.walletLinked, true);
  assert.equal(user.moderator, false);
  assert.equal(user.github, false);
  assert.doesNotMatch(JSON.stringify(user), /0x[a-f0-9]{40}|@/i);
  const other = browser();
  denied(await other.verify(account, message));
  assert.equal(await other.user(), null);
});

test('wallet · a fresh email session can link a wallet and later sign in to the same account', async t => {
  const { db, browser } = fixture(t);
  const client = browser();
  const account = wallet();
  denied(await client.send('wallet-challenge', { address: account.address, chainId, intent: 'link' }));
  const user = await client.emailLogin('reader@example.test', 'Echo');
  const message = await client.challenge(account, 'link');
  assert.equal((await client.verify(account, message, 'link')).status, 200);
  assert.equal(db.prepare('SELECT userId FROM walletAddress').get().userId, user.id);
  const next = browser();
  assert.equal((await next.verify(account, await next.challenge(account))).status, 200);
  const restored = await next.user();
  assert.equal(restored.id, user.id);
  assert.equal(restored.alias, 'Echo');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM user').get().n, 1);
});

test('wallet · linking never merges an existing wallet account with an email account', async t => {
  const { db, browser } = fixture(t);
  const first = browser();
  const account = wallet();
  assert.equal((await first.verify(account, await first.challenge(account))).status, 200);
  const owner = await first.user();
  const second = browser();
  const reader = await second.emailLogin('reader@example.test', 'Echo');
  assert.notEqual(reader.id, owner.id);
  const message = await second.challenge(account, 'link');
  assert.equal((await second.verify(account, message, 'link')).status, 409);
  assert.equal((await second.user()).id, reader.id);
  assert.equal(db.prepare('SELECT userId FROM walletAddress').get().userId, owner.id);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM user').get().n, 2);
});

test('wallet · an old session cannot start manual linking', async t => {
  const { db, browser } = fixture(t);
  const client = browser();
  await client.emailLogin('reader@example.test', 'Echo');
  db.exec("UPDATE session SET createdAt = '2000-01-01T00:00:00.000Z'");
  denied(await client.send('wallet-challenge', { address: wallet().address, chainId, intent: 'link' }));
});

test('wallet · a link signature belongs to one session, one purpose and one time window', async t => {
  const { db, browser } = fixture(t);
  const first = browser();
  const second = browser();
  const account = wallet();
  await first.emailLogin('first@example.test', 'Echo');
  await second.emailLogin('second@example.test', 'Pulse');
  const message = await first.challenge(account, 'link');
  denied(await second.verify(account, message, 'link'));
  denied(await browser().verify(account, message, 'login'));
  db.exec('UPDATE wallet_challenges SET expires = 0');
  denied(await first.verify(account, message, 'link'));
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM walletAddress').get().n, 0);
});
