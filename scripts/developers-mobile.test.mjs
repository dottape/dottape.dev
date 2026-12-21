import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { createHash, randomBytes } from 'node:crypto';
import { communityDB } from './helpers/community-db.mjs';
import { validCallback, matchesReturn } from '../apps/developers/callback.mjs';

const hooks = registerHooks({
  resolve(specifier, context, next) {
    return specifier === 'cloudflare:workers'
      ? { shortCircuit: true, url: 'data:text/javascript,export class WorkerEntrypoint {}' }
      : next(specifier, context);
  },
});
const { createClient, oauthFetch, consent } = await import('../apps/developers/oauth.mjs');
hooks.deregister();

const native = 'com.example.reader:/oauth/callback';
const android = 'org.example.my-reader://oauth/callback';
const claimed = 'https://reader.example.org/mobile/return';
const random = () => randomBytes(32).toString('base64url');

test('only strict third-party mobile callbacks, claimed HTTPS and sandbox loopback are allowed', async () => {
  for (const uri of [native, android, claimed]) {
    assert.equal(validCallback(uri, true), true);
    assert.equal(validCallback(uri, false), true);
  }
  for (const host of ['localhost', '127.0.0.1', '[::1]']) {
    assert.ok(validCallback('http://' + host + ':9090/oauth/callback', true));
    assert.equal(validCallback('http://' + host + ':9090/oauth/callback', false), false);
    assert.equal(validCallback('https://' + host + '/oauth/callback', false), false);
  }
  for (const uri of [null, 'reader:/oauth/callback', 'example.reader:/oauth/callback', 'com..reader:/oauth/callback',
    'app.unstream.player.ios://oauth/callback', 'dev.dottape.mobile:/oauth/callback',
    'com.example.-reader:/oauth/callback', 'com.example.reader-:/oauth/callback', 'com.example.READER:/oauth/callback',
    native + '/', native + '#', native + '?code=preloaded', native + '?%73tate=x', native + '?iss=fake',
    'com.example.reader:///oauth/callback', 'com.example.reader://oauth:443/callback', 'com.example.reader://x@oauth/callback',
    'com.example.reader:/a/../oauth/callback', 'javascript:alert(1)', 'data:text/plain,abc', 'intent://oauth/callback',
    'https://@example.org/path', 'https://*.example.org', 'https://example.org/cb#', 'http://remote.test/callback']) {
    assert.equal(validCallback(uri, true), false, String(uri));
    await assert.rejects(createClient({}, 'sandbox', 'Reader', uri), /Invalid callback/);
  }
});

test('return matching compares private schemes, authorities, paths and original parameters', () => {
  const registered = android + '?mode=one%20two&section=3';
  const query = '?mode=one+two&section=3&code=ok&state=auth';
  assert.ok(matchesReturn(registered, android + query, false));
  assert.ok(matchesReturn(registered, registered + '&error=access_denied&state=auth', false));
  for (const target of [native + query, android.replace('org.', 'com.') + query, android.replace('://', ':/') + query,
    android.replace('oauth', 'other') + query, android + '/more' + query, android + query + '#',
    android + query + '&section=4', android + query + '&code=other', android + '?code=ok',
    android + query.replace('section=3', 'section=4'), android + query + '&next=other']) {
    assert.equal(matchesReturn(registered, target, false), false, target);
  }
  assert.equal(matchesReturn('http://localhost:3000/cb', 'http://localhost:3001/cb?code=ok', true), false);
  assert.equal(matchesReturn(claimed, claimed.replace('https:', 'http:') + '?code=ok', true), false);
});

for (const callback of [native, android + '?platform=mobile', claimed]) {
  test('public client with S256 exchanges a code only for the registered URI ' + callback, async t => {
    const { db, DB } = communityDB(t);
    db.exec(readFileSync(new URL('../apps/developers/schema.sql', import.meta.url), 'utf8'));
    const session = { subject: random(), grantId: random(), alias: 'Reader', lang: 'en' };
    const storage = new Map();
    const env = { DB, ISSUER:{developersActive:async () => true}, PRODUCTION_OAUTH_KV: {
      async get(key, options) {
        const value = storage.get(key);
        return value && options?.type === 'json' ? JSON.parse(value) : value ?? null;
      },
      async put(key, value) { storage.set(key, value); },
      async delete(key) { storage.delete(key); },
      async list() { return { keys: [], list_complete: true }; },
    } };
    const clientId = await createClient(env, 'production', 'Reader', callback);
    db.prepare("INSERT INTO apps (id,owner,name,stage) VALUES ('app',?,'Reader','production')").run(session.subject);
    db.prepare("INSERT INTO clients (app_id,stage,client_id,callback,enabled) VALUES ('app','production',?,?,1)")
      .run(clientId, callback);
    const verifier = random();
    const state = random();
    db.exec("UPDATE apps SET revision='r'");
    db.prepare('INSERT INTO disclosures VALUES (?,?,?,?)').run('app','r','["profile"]','Only for this reader');
    const issuer = 'https://auth.dottape.dev';
    const authorize = (changes = {}) => oauthFetch(new Request(issuer + '/oauth/authorize?' + new URLSearchParams({
      response_type: 'code', client_id: clientId, redirect_uri: callback, scope: 'profile', state,
      code_challenge_method: 'S256', code_challenge: createHash('sha256').update(verifier).digest('base64url'), ...changes,
    })), env, {}, session);
    assert.equal((await authorize({ code_challenge_method: 'plain' })).status, 400);
    const other = 'net.example.reader:/oauth/callback';
    assert.equal((await authorize({ redirect_uri: other })).status, 400);
    const response = await authorize();
    assert.equal(response.status, 303);
    const handle = new URL(response.headers.get('Location')).searchParams.get('consent');
    const target = await consent(env, session, handle, true);
    assert.ok(matchesReturn(callback, target, false));
    const query = new URL(target).searchParams;
    assert.equal(query.get('state'), state);
    assert.equal(query.get('iss'), issuer);
    const exchange = redirect_uri => oauthFetch(new Request(issuer + '/oauth/token', {
      method: 'POST', body: new URLSearchParams({
        grant_type: 'authorization_code', client_id: clientId, redirect_uri, code: query.get('code'), code_verifier: verifier,
      }),
    }), env, {}, null);
    assert.equal((await exchange(other)).status, 400);
    const token = await exchange(callback);
    assert.equal(token.status, 200);
    assert.ok((await token.json()).access_token);
  });
}
