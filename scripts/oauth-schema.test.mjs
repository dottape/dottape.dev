import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { options } from '../apps/docs/community/auth.mjs';
import { communityDB } from './helpers/community-db.mjs';

const resolve = createRequire(new URL('../apps/docs/package.json', import.meta.url)).resolve;
const { betterAuth } = await import(resolve('better-auth'));
const { getMigrations } = await import(resolve('better-auth/db/migration'));
const { oauthProvider } = await import(resolve('@better-auth/oauth-provider'));
const migration = readFileSync(new URL('../apps/docs/community/oauth-provider.sql', import.meta.url), 'utf8');
const scopes = ['profile', 'community:read', 'community:write'];
const resource = 'https://community.dottape.dev';

function config(DB) {
  const base = options({ DB, BETTER_AUTH_SECRET: crypto.randomUUID() + crypto.randomUUID() });
  const provider = oauthProvider({
    loginPage: '/login', consentPage: '/consent', disableJwtPlugin: true, allowDynamicClientRegistration: false,
    grantTypes: ['authorization_code'], enforcePerClientResources: true, scopes,
  });
  return { ...base, plugins: [...base.plugins, provider] };
}

test('the additive OAuth migration matches the installed adapter schema and preserves existing rows on replay', async t => {
  const { db } = communityDB(t);
  const reference = communityDB(t).db;
  const expected = await getMigrations(config(reference));
  assert.deepEqual(expected.schemaProblems, []);
  await expected.runMigrations();
  const schema = database => database.prepare("SELECT name, sql FROM sqlite_master WHERE name LIKE 'oauth%' ORDER BY name").all();

  db.exec(`INSERT INTO user(id, name, email, emailVerified, createdAt, updatedAt)
    VALUES ('member','Existing','existing@example.test',1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`);
  const original = db.prepare('SELECT * FROM user').all();
  db.exec(migration);
  assert.deepEqual(schema(db), schema(reference));
  const remaining = await getMigrations(config(db));
  assert.deepEqual(remaining.schemaProblems, []);
  assert.deepEqual(remaining.toBeCreated, []);
  assert.deepEqual(remaining.toBeAdded, []);
  assert.deepEqual(remaining.toBeAddedIndexes, []);
  db.exec("UPDATE oauthClient SET disabled = 1 WHERE clientId = 'unstream-ios'");
  db.exec(migration);
  assert.deepEqual(db.prepare('SELECT * FROM user').all(), original);
  assert.equal(db.prepare("SELECT disabled FROM oauthClient WHERE clientId = 'unstream-ios'").get().disabled, 1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM oauthClient').get().n, 2);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM oauthClientResource').get().n, 2);
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
});

for (const platform of ['ios', 'android']) {
  test(platform + ' registration works with the provider and requires a registered redirect and S256', async t => {
    const { db, DB } = communityDB(t);
    db.exec(migration);
    const clientId = 'unstream-' + platform;
    const redirect = 'app.unstream.player.' + platform + '://oauth/callback';
    const row = db.prepare('SELECT * FROM oauthClient WHERE clientId = ?').get(clientId);
    assert.deepEqual([row.applicationType, row.subjectType, row.tokenEndpointAuthMethod, row.clientSecret],
      ['native', 'public', 'none', null]);
    assert.deepEqual([row.disabled, row.skipConsent, row.requirePKCE], [0, 0, 1]);
    assert.deepEqual(JSON.parse(row.grantTypes), ['authorization_code']);
    assert.deepEqual(JSON.parse(row.responseTypes), ['code']);
    assert.deepEqual(JSON.parse(row.scopes), scopes);
    assert.deepEqual(JSON.parse(row.redirectUris), [redirect]);
    assert.equal(db.prepare('SELECT resourceId FROM oauthClientResource WHERE clientId = ?').get(clientId).resourceId, resource);
    const settings = config(DB);
    const auth = betterAuth(settings);
    async function authorize(patch) {
      const query = new URLSearchParams({
        response_type: 'code', client_id: clientId, redirect_uri: redirect, state: 's'.repeat(43),
        scope: scopes.join(' '), resource, code_challenge: 'b'.repeat(43), code_challenge_method: 'S256',
      });
      for (const [k, v] of Object.entries(patch)) {
        if (v === null) query.delete(k);
        else query.set(k, v);
      }
      const response = await auth.handler(new Request(settings.baseURL + settings.basePath + '/oauth2/authorize?' + query, {
        headers: { accept: 'text/html', 'cf-connecting-ip': '192.0.2.1' },
      }));
      assert.equal(response.status, 302);
      return new URL(response.headers.get('location'), settings.baseURL);
    }
    for (const patch of [{}, { resource: null }]) {
      const login = await authorize(patch);
      assert.equal(login.origin + login.pathname, settings.baseURL + '/login');
    }
    const other = platform === 'ios' ? 'android' : 'ios';
    const mismatch = await authorize({ redirect_uri: 'app.unstream.player.' + other + '://oauth/callback' });
    assert.equal(mismatch.origin, settings.baseURL);
    assert.equal(mismatch.searchParams.get('error'), 'invalid_redirect');
    for (const [patch, error] of [
      [{ code_challenge_method: 'plain' }, 'invalid_request'],
      [{ code_challenge: null, code_challenge_method: null }, 'invalid_request'],
      [{ scope: 'offline_access' }, 'invalid_scope'],
      [{ resource: 'https://other.invalid' }, 'invalid_target'],
    ]) {
      const failure = await authorize(patch);
      assert.equal(failure.searchParams.get('error'), error);
      assert.equal(failure.href.split('?')[0], redirect);
    }
  });
}
