import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { options, organizationModels } from '../apps/api/community/auth.mjs';
import { communityDB } from './helpers/community-db.mjs';

const resolve = createRequire(new URL('../apps/api/package.json', import.meta.url)).resolve;
const { getMigrations } = await import(resolve('better-auth/db/migration'));
const { organization } = await import(resolve('better-auth/plugins/organization'));
const sql = name => readFileSync(new URL('../apps/docs/community/' + name + '.sql', import.meta.url), 'utf8');
const ownership = sql('oauth-organizations');

function fixture(t) {
  const { db } = communityDB(t);
  for (const name of ['usernames', 'oauth-provider', 'oauth-preferences', 'oauth-community', 'oauth-desktop', 'oauth-developers']) {
    db.exec(sql(name));
  }
  db.exec(`INSERT INTO user(id,name,email,emailVerified,createdAt,updatedAt) VALUES
    ('founder','Reader','account@example.test',1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
    ('other','frnwtr','frnwtr@example.test',1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
    INSERT INTO community_usernames(account_id,username,claimed_at) VALUES ('founder','frnwtr',unixepoch());
    INSERT INTO oauthClient(id,clientId,redirectUris) VALUES ('extra','extra','[]');
    UPDATE oauthClient SET disabled=1 WHERE clientId='unstream-ios';`);
  return db;
}

test('issuer models match the installed organization plugin without active sessions or administration', async t => {
  const db = fixture(t);
  db.exec(ownership);
  const reference = communityDB(t).db;
  function config(DB, plugin) {
    const base = options({ DB, BETTER_AUTH_SECRET: crypto.randomUUID() + crypto.randomUUID() });
    return { ...base, plugins: [...base.plugins, plugin] };
  }
  await (await getMigrations(config(reference, organization()))).runMigrations();
  const schema = db => db.prepare(`SELECT name, sql FROM sqlite_master WHERE tbl_name IN
    ('member','organization','invitation') ORDER BY name`).all();
  assert.deepEqual(schema(db), schema(reference));
  const models = organizationModels();
  assert.deepEqual(Object.keys(models).sort(), ['id','schema']);
  const remaining = await getMigrations(config(db, models));
  for (const key of ['schemaProblems', 'toBeCreated', 'toBeAdded', 'toBeAddedIndexes']) assert.deepEqual(remaining[key], []);
  assert.equal(db.prepare("SELECT 1 FROM pragma_table_info('session') WHERE name='activeOrganizationId'").get(), undefined);
});

test('verified handle owns only the two first-party organizations and deletion preserves the registrations', t => {
  const db = fixture(t);
  const clients = () => db.prepare('SELECT * FROM oauthClient ORDER BY clientId').all();
  const before = clients();
  db.exec(ownership);
  const expected = before.map(row => ({ ...row, referenceId: row.clientId === 'extra' ? null :
    row.clientId.startsWith('unstream-') ? 'unstream' : 'dottape' }));
  const owners = () => db.prepare('SELECT * FROM member ORDER BY organizationId').all();
  const original = owners();
  assert.deepEqual(original.map(row => [row.organizationId,row.userId,row.role]),
    [['dottape','founder','owner'],['unstream','founder','owner']]);
  db.exec(ownership);
  assert.deepEqual(owners(), original);
  assert.deepEqual(clients().map(row => ({ ...row })), expected);
  db.exec("DELETE FROM user WHERE id='founder'");
  assert.deepEqual(owners(), []);
  assert.deepEqual(clients().map(row => ({ ...row })), expected);
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
  db.exec("INSERT INTO community_usernames(account_id,username,claimed_at) VALUES ('other','frnwtr',unixepoch())");
  assert.throws(() => db.exec(ownership), /NOT NULL/);
  assert.deepEqual(owners(), []);
});

for (const conflict of [
  "DELETE FROM community_usernames",
  "UPDATE user SET emailVerified=0 WHERE id='founder'",
  "UPDATE oauthClient SET userId='other' WHERE clientId='community-web'",
  "UPDATE oauthClient SET referenceId='other' WHERE clientId='unstream-ios'",
  "UPDATE oauthClient SET referenceId='dottape' WHERE clientId='extra'",
  "DELETE FROM oauthClient WHERE clientId='developers-web'",
]) {
  test('ownership migration refuses conflicting state: ' + conflict, t => {
    const db = fixture(t);
    db.exec(conflict);
    const before = db.prepare('SELECT * FROM oauthClient').all();
    assert.throws(() => db.exec(ownership), /NOT NULL/);
    assert.deepEqual(db.prepare('SELECT * FROM oauthClient').all(), before);
    assert.deepEqual(db.prepare('SELECT * FROM member').all(), []);
    assert.deepEqual(db.prepare('SELECT * FROM organization').all(), []);
  });
}

test('replay rejects another owner without changing either organization', t => {
  const db = fixture(t);
  db.exec(ownership);
  db.exec("UPDATE member SET userId='other' WHERE organizationId='unstream'");
  const before = db.prepare('SELECT * FROM member').all();
  assert.throws(() => db.exec(ownership), /NOT NULL/);
  assert.deepEqual(db.prepare('SELECT * FROM member').all(), before);
});
