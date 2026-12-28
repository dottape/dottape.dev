import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { decide, inventory, manage } from '../apps/developers/manage.mjs';
import { communityDB } from './helpers/community-db.mjs';

const owner = { subject: 'owner', alias: 'A', grantId: 'owner-grant', lang: 'en' };
const reviewer = { ...owner, subject: 'reviewer', alias: 'B', grantId: 'review-grant' };
const app = { name: 'Test player', callback: 'http://localhost:3000/callback' };
const production = { callback: 'https://player.example/return', purpose: 'A desktop client for listening.',
  scopes: ['profile'], sharing: 'Only our player uses the profile.' };
const hash = key => createHash('sha256').update(key).digest('hex');

function fixture(t) {
  const { db, DB } = communityDB(t);
  db.exec(readFileSync(new URL('../apps/developers/schema.sql', import.meta.url), 'utf8'));
  const calls = [];
  const env = { DB };
  const oauth = {
    async createClient(_, stage, name, callback) {
      calls.push({ stage, name, callback });
      return stage + '-' + calls.length;
    },
    async consent(_, session, id, accept) {
      const row = db.prepare('DELETE FROM consents WHERE id=? AND subject=? RETURNING id').get(id, session.subject);
      return row && 'https://player.example/return?' + (accept ? 'code=abc' : 'error=access_denied');
    },
  };
  async function send(action, body, session = owner, type = 'application/json') {
    const request = new Request('https://developers.dottape.dev/manage/' + action, body === undefined ? {} : {
      method: 'POST', headers: { 'Content-Type': type }, body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    const response = await manage(request, env, session, oauth);
    return { status: response.status, ...await response.json() };
  }
  async function register() {
    const { key } = await send('create', app);
    const { apps } = await send('session');
    return { key, id: apps[0].id };
  }
  const current = id => db.prepare('SELECT revision FROM apps WHERE id=?').get(id).revision;
  const review = (id, approve, revision = current(id), subject = reviewer.subject) =>
    decide(env, oauth, { id, approve, revision, reviewer: subject }).then(result => result.ok);
  return { db, env, oauth, calls, send, register, current, review };
}

test('management validates callbacks and JSON before contacting OAuth', async t => {
  const { calls, send } = fixture(t);
  assert.deepEqual(await send('session', undefined, null), { status: 200, user: null });
  assert.equal((await send('create', app, null)).status, 401);
  assert.equal((await send('create', app, owner, 'text/plain')).status, 415);
  for (const body of ['{', { ...app, owner: 'other' }, { ...app, name: ' a ' }, { ...app, name: 'x'.repeat(61) }]) {
    assert.equal((await send('create', body)).status, 400);
  }
  for (const callback of ['http://example.org/', 'https://user@site.org/', 'https://site.org/#', 'https://site.org/#abc',
    'https://user:pass@site.org', 'https:///site.org', 'https://*.example.org', 'https://site.org/*', 'javascript:alert(1)', 'https://site.org/' + 'a'.repeat(520)]) {
    assert.equal((await send('create', { ...app, callback })).status, 400, callback);
  }
  assert.equal(calls.length, 0);
  assert.equal((await send('create', { ...app, callback: 'http://127.0.0.1:8080/' })).status, 200);
});

test('one-time keys stay hashed, isolated by owner and stage, and permanently disabled', async t => {
  const { db, register, send } = fixture(t);
  const { key, id } = await register();
  assert.match(key, /^dt_sandbox_[0-9a-f]{64}$/);
  const saved = () => db.prepare('SELECT key_hash FROM clients WHERE app_id=?').get(id).key_hash;
  assert.equal(saved(), hash(key));
  const view = await send('session');
  assert.equal(view.apps[0].sandbox.hasKey, true);
  assert.equal(view.apps[0].production, null);
  assert.ok(!JSON.stringify(view).includes(key) && !JSON.stringify(view).includes(hash(key)));
  assert.deepEqual((await send('session', undefined, reviewer)).apps, []);
  const client = { id, stage: 'sandbox' };
  for (const action of ['disable', 'rotate']) assert.equal((await send(action, client, reviewer)).status, 409);
  assert.equal((await send('rotate', { id, stage: 'production' })).status, 409);
  const rotated = await send('rotate', client);
  assert.notEqual(rotated.key, key);
  assert.equal(saved(), hash(rotated.key));
  await Promise.all([send('rotate', client), send('disable', client)]);
  assert.equal(saved(), null);
  assert.equal((await send('rotate', client)).status, 409);
  assert.equal((await send('request', { id, ...production })).status, 409);
});

test('private review rejects self-approval, stale revisions and duplicate decisions', async t => {
  const { db, env, send, register, calls, review, current } = fixture(t);
  const { id } = await register();
  const request = { id, ...production };
  for (const callback of [app.callback, 'https://localhost/cb', 'https://127.0.0.1/cb', 'https://[::1]/cb']) {
    assert.equal((await send('request', { ...request, callback })).status, 400);
  }
  assert.equal((await send('request', request, reviewer)).status, 409);
  const pending = await Promise.all([send('request', request), send('request', { ...request, purpose: 'A competing purpose', sharing: 'Different recipients', scopes: ['profile','alias'] })]);
  assert.deepEqual(pending.map(r => r.status).sort(), [200, 409]);
  const first = current(id);
  assert.equal(db.prepare('SELECT count(*) n FROM disclosures').get().n, 1);
  assert.equal((await send('review', { id, approve: true, revision: first }, { ...reviewer, reviewer: true })).status, 404);
  assert.deepEqual(await send('session', undefined, reviewer), { status: 200, user: { alias: 'B' }, apps: [], connections: [], organizations: [], consent: null });
  const list = await inventory(env, 1);
  assert.deepEqual(list, { total: 1, apps: [{ ...request, stage: 'pending', name: app.name, revision: first,
    sandboxId: 'sandbox-1', sandboxCallback: app.callback, sandboxEnabled: true, productionEnabled: false, clientId: null }] });
  assert.equal(await review(id, true, first, owner.subject), false);
  assert.equal(await review(id, false, first, null), true);
  assert.equal((await send('session')).apps[0].stage, 'rejected');
  assert.equal((await send('request', { ...request, scopes: ['profile','alias'], sharing: '  Our team only  ' })).status, 200);
  const second = current(id);
  const pendingApp = (await send('session')).apps[0];
  assert.deepEqual(pendingApp.scopes, ['profile','alias']);
  assert.equal(pendingApp.sharing, 'Our team only');
  assert.equal(db.prepare('SELECT sharing FROM disclosures WHERE revision=?').get(first).sharing, production.sharing);
  assert.notEqual(first, second);
  assert.equal(await review(id, true, first), false);
  const results = await Promise.all([review(id, true), review(id, true)]);
  assert.deepEqual(results.sort(), [false, true]);
  assert.equal(await review(id, false), false);
  assert.deepEqual(calls, [{ stage: 'sandbox', ...app }, { stage: 'production', name: app.name, callback: production.callback }]);
  assert.deepEqual(db.prepare('SELECT revision,approved,reviewer FROM decisions ORDER BY rowid').all().map(row => ({ ...row })), [
    { revision: first, approved: 0, reviewer: null }, { revision: second, approved: 1, reviewer: reviewer.subject },
  ]);
  const view = (await send('session')).apps[0];
  assert.equal(view.stage, 'production');
  assert.deepEqual(view.production, { clientId: 'production-2', callback: production.callback, enabled: true, hasKey: false });
  assert.match((await send('rotate', { id, stage: 'production' })).key, /^dt_production_/);
  assert.equal((await send('disable', { id, stage: 'production' })).status, 200);
  assert.equal((await send('request', request)).status, 409);
  assert.equal((await send('session')).apps[0].sandbox.enabled, true);
});

test('inventory groups pending apps first and paginates without exposing owner or key hashes', async t => {
  const { env, send, register } = fixture(t);
  const { id } = await register();
  for (let i = 0; i < 25; i++) await send('create', app, { ...owner, subject: 'user-' + i });
  await send('request', { id, ...production });
  const first = await inventory(env, 1);
  const second = await inventory(env, 2);
  assert.equal(first.total, 26);
  assert.equal(first.apps.length, 25);
  assert.equal(first.apps[0].id, id);
  assert.equal(second.apps.length, 1);
  assert.equal(new Set([...first.apps, ...second.apps].map(a => a.id)).size, 26);
  assert.ok(first.apps.every(a => !Object.hasOwn(a, 'owner') && !Object.hasOwn(a, 'key_hash')));
  await assert.rejects(inventory(env, 0), RangeError);
});

test('failed provisioning releases capacity and review leases and excludes sensitive errors', async t => {
  const { db, oauth, register, send, review } = fixture(t);
  const create = oauth.createClient;
  oauth.createClient = async () => { throw Error('private upstream failure'); };
  assert.deepEqual(await send('create', app), { status: 503, error: 'unavailable' });
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM apps').get().n, 0);
  oauth.createClient = create;
  const { id } = await register();
  await send('request', { id, ...production });
  oauth.createClient = async () => null;
  assert.equal(await review(id, true), false);
  oauth.createClient = create;
  assert.equal(await review(id, true), true);
  const results = await Promise.all(Array.from({ length: 20 }, () => send('create', app)));
  assert.equal(results.filter(r => r.error === 'limit').length, 1);
  assert.equal((await send('session')).apps.length, 20);
});

test('consent details require the correct subject, unexpired state and an enabled client', async t => {
  const { db, register, send } = fixture(t);
  const { id } = await register();
  db.exec("INSERT INTO consents VALUES ('abc','reviewer','sandbox-1','{\"scope\":[\"profile\"],\"state\":\"sensitive\"}',unixepoch()+60),('past','reviewer','sandbox-1','{\"scope\":[\"profile\"],\"state\":\"sensitive\"}',unixepoch()-1)");
  const query = () => send('session?consent=abc', undefined, reviewer);
  assert.equal((await query()).consent, null);
  db.prepare("INSERT INTO sandbox_testers VALUES (?, 'reviewer', 'tester', 'first')").run(id);
  assert.deepEqual((await query()).consent, { id: 'abc', name: app.name, stage: 'sandbox', callback: app.callback,
    scopes: ['profile'], sharing: '', purpose: '' });
  assert.equal((await send('session?consent=abc')).consent, null);
  assert.equal((await send('consent', { id: 'past', accept: true }, reviewer)).status, 409);
  assert.equal((await send('consent', { id: 'abc', accept: true })).status, 409);
  assert.match((await send('consent', { id: 'abc', accept: false }, reviewer)).redirect, /access_denied/);
  assert.equal((await send('consent', { id: 'abc', accept: true }, reviewer)).status, 409);
  db.exec("INSERT INTO consents VALUES ('abc','reviewer','sandbox-1','{\"scope\":[\"profile\"],\"state\":\"sensitive\"}',unixepoch()+60)");
  await send('disable', { id, stage: 'sandbox' });
  assert.equal((await query()).consent, null);
  assert.equal((await send('consent', { id: 'abc', accept: true }, reviewer)).status, 409);
});

test('expired review leases can be reclaimed without letting a late approval overwrite a new decision', async t => {
  const { db, oauth, register, send, review } = fixture(t);
  const { id } = await register();
  await send('request', { id, ...production });
  const slow = Promise.withResolvers();
  const started = Promise.withResolvers();
  oauth.createClient = async () => {
    started.resolve();
    return slow.promise;
  };
  const old = review(id, true);
  await started.promise;
  assert.equal(await review(id, false), false);
  db.exec("UPDATE clients SET review_lock='0:expired' WHERE stage='production'");
  assert.equal(await review(id, false), true);
  slow.resolve('too-late');
  assert.equal(await old, false);
  const view = (await send('session')).apps[0];
  assert.equal(view.stage, 'rejected');
  assert.equal(view.production.enabled, false);
  assert.equal(view.production.clientId, null);
});

test('only an app owner can add and remove verified sandbox testers by handle', async t => {
  const { env, send, register, db } = fixture(t);
  const {id} = await register();
  await register();
  let calls = 0;
  env.ISSUER = { developersTester: async proof => {
    calls++;
    assert.equal(proof.subject,owner.subject);
    assert.equal(proof.grantId,owner.grantId);
    return {builder:owner.subject,listener:'listener-id'}[proof.username] ?? null;
  } };
  const add = {id,username:'listener',add:true};
  assert.equal((await send('tester',add,reviewer)).status,404);
  assert.equal(calls,0);
  assert.equal((await send('tester',{...add,username:'unknown'})).status,404);
  assert.equal((await send('tester',{...add,username:'builder'})).status,409);
  assert.equal((await send('tester',{...add,username:'a@b.c'})).status,400);
  assert.equal((await send('tester',add)).status,200);
  assert.equal((await send('tester',add)).status,409);
  const ownerApps = (await send('session')).apps;
  assert.deepEqual(ownerApps.find(a => a.id === id).testers,['listener']);
  assert.deepEqual(ownerApps.find(a => a.id !== id).testers,[]);
  assert.deepEqual((await send('session',undefined,{...reviewer,subject:'listener-id'})).apps,[]);
  const remove = {...add,add:false};
  assert.equal((await send('tester',remove,reviewer)).status,404);
  assert.equal((await send('tester',remove)).status,200);
  assert.equal(db.prepare('SELECT count(*) n FROM sandbox_testers').get().n,0);
});

test('production requires a complete disclosure and a matching revision before provisioning', async t => {
  const { db, calls, send, register, review, current } = fixture(t);
  const { id } = await register();
  for (const fields of [
    { scopes: undefined }, { scopes: [] }, { scopes: ['alias'] }, { scopes: ['profile','email'] },
    { scopes: ['alias','profile'] }, { scopes: ['profile','profile'] }, { sharing: undefined },
    { sharing: '  none  ' }, { sharing: 'x'.repeat(501) },
  ]) assert.equal((await send('request', { id, ...production, ...fields })).status, 400);
  assert.equal(current(id), null);
  assert.equal((await send('request', { id, ...production })).status, 200);
  db.exec("UPDATE disclosures SET revision='other'");
  assert.equal(await review(id, true), false);
  assert.equal(calls.length, 1);
  assert.equal(await review(id, false), true);
});

test('a disclosure lost during provisioning leaves the request pending and releases the lease', async t => {
  const { db, oauth, send, register, review } = fixture(t);
  const { id } = await register();
  await send('request', { id, ...production });
  oauth.createClient = async () => {
    db.exec('DELETE FROM disclosures');
    return 'unused';
  };
  assert.equal(await review(id, true), false);
  assert.equal((await send('session')).apps[0].stage, 'pending');
  assert.equal(await review(id, false), true);
});

test('production consent displays only requested scopes and rejects undeclared access', async t => {
  const { db, send, register, review } = fixture(t);
  const { id } = await register();
  await send('request', { id, ...production });
  assert.equal(await review(id, true), true);
  const consent = () => send('session?consent=abc', undefined, reviewer);
  db.prepare("INSERT INTO consents VALUES ('abc','reviewer','production-2',?,unixepoch()+60)")
    .run(JSON.stringify({ scope: ['profile','alias'] }));
  assert.equal((await consent()).consent, null);
  assert.equal((await send('consent', { id: 'abc', accept: true }, reviewer)).status, 409);
  db.prepare("UPDATE consents SET request=? WHERE id='abc'").run(JSON.stringify({ scope: ['profile'] }));
  assert.deepEqual((await consent()).consent, { id: 'abc', name: app.name, stage: 'production', ...production });
});

test('connections expose only active personal grants and disconnect revokes exactly the selected grant', async t => {
  const { db, send, register } = fixture(t);
  await register();
  db.exec(`INSERT INTO grants(id,client_id,subject,scopes,revoked) VALUES
    ('old','sandbox-1','owner','["profile"]',unixepoch()),
    ('mine','sandbox-1','owner','["profile","alias"]',NULL),
    ('theirs','sandbox-1','reviewer','["profile"]',NULL)`);
  assert.deepEqual((await send('session')).connections,
    [{ id: 'mine', name: app.name, stage: 'sandbox', scopes: ['profile','alias'] }]);
  assert.equal((await send('disconnect', { id: 'theirs' })).status, 404);
  assert.equal((await send('disconnect', { id: 'mine' }, null)).status, 401);
  const race = await Promise.all([send('disconnect', { id: 'mine' }), send('disconnect', { id: 'mine' })]);
  assert.deepEqual(race.map(r => r.status).sort(), [200,404]);
  assert.deepEqual((await send('session')).connections, []);
  assert.deepEqual((await send('session', undefined, reviewer)).connections,
    [{ id: 'theirs', name: app.name, stage: 'sandbox', scopes: ['profile'] }]);
});

test('approval requires a valid trimmed purpose both before and after provisioning', async t => {
  const { db, calls, oauth, send, register, review } = fixture(t);
  const { id } = await register();
  await send('request', { id, ...production });
  const purpose = db.prepare('UPDATE apps SET purpose=? WHERE id=?');
  for (const invalid of [null, '   too short   ', '\t\nshort\t\t\t', 'a'.repeat(501)]) {
    purpose.run(invalid, id);
    assert.equal(await review(id, true), false);
  }
  assert.equal(calls.length, 1);
  purpose.run(production.purpose, id);
  oauth.createClient = async () => {
    purpose.run('', id);
    return 'unused';
  };
  assert.equal(await review(id, true), false);
  assert.equal(db.prepare('SELECT purpose FROM apps WHERE id=?').get(id).purpose, '');
  assert.equal((await send('session')).apps[0].stage, 'pending');
  assert.equal(await review(id, false), true);
});

test('consent permits only a profile-only reduction on acceptance and forwards the choice', async t => {
  const { db, oauth, register, send } = fixture(t);
  await register();
  db.prepare("INSERT INTO consents VALUES ('abc','owner','sandbox-1',?,unixepoch()+60)")
    .run(JSON.stringify({ scope: ['profile','alias'] }));
  const choices = [];
  oauth.consent = async (_, session, id, accept, scopes) => {
    choices.push({ id, accept, scopes });
    return 'https://player.example/return';
  };
  for (const scopes of [[], ['alias'], ['profile','alias'], ['profile','profile'], null]) {
    assert.equal((await send('consent', { id: 'abc', accept: true, scopes })).status, 400);
  }
  assert.equal((await send('consent', { id: 'abc', accept: false, scopes: ['profile'] })).status, 400);
  assert.equal((await send('consent', { id: 'abc', accept: true, scopes: ['profile'] })).status, 200);
  assert.equal((await send('consent', { id: 'abc', accept: true })).status, 200);
  assert.equal((await send('consent', { id: 'abc', accept: false })).status, 200);
  assert.deepEqual(choices, [
    { id: 'abc', accept: true, scopes: ['profile'] },
    { id: 'abc', accept: true, scopes: undefined },
    { id: 'abc', accept: false, scopes: undefined },
  ]);
});

test('organization permissions require explicit, bounded consent and survive disclosure migration', async t => {
  const { db, send, register, review, oauth } = fixture(t);
  const { id } = await register();
  const scopes = ['profile','organizations:read','memberships:read','members:read'];
  assert.equal((await send('request', { ...production, id, scopes })).status, 200);
  const sql = readFileSync(new URL('../apps/developers/organization-scopes.sql',import.meta.url), 'utf8');
  db.exec(sql);
  assert.deepEqual((await send('session')).apps[0].scopes, scopes);
  assert.equal(await review(id,true),true);
  db.prepare("INSERT INTO consents VALUES ('org','owner','sandbox-1',?,unixepoch()+60)")
    .run(JSON.stringify({ clientId: 'sandbox-1', scope: scopes }));
  const { consent } = await send('session?consent=org');
  assert.equal(consent.organizations.length,2);
  assert.deepEqual(Object.keys(consent.organizations[0]).sort(),['id','name','role']);
  const selection = consent.organizations[0].id;
  for (const invalid of [{}, {scopes}, {scopes,organizations:[]}, {scopes,organizations:[selection,selection]},
    {scopes,organizations:Array.from({length:21},(_,i)=>'id'+i)}, {scopes:['profile'],organizations:[selection]},
    {scopes:['profile','memberships:read']}, {scopes:['profile','alias']}, {accept:false,scopes,organizations:[selection]}]) {
    assert.equal((await send('consent',{id:'org',accept:true,...invalid})).status,400);
  }
  let choice;
  oauth.consent = async (_,session,id,accept,selected,organizations) => {
    choice={selected,organizations};
    return 'https://player.example/return';
  };
  assert.equal((await send('consent',{id:'org',accept:true,scopes,organizations:[selection]})).status,200);
  assert.deepEqual(choice,{selected:scopes,organizations:[selection]});
});
