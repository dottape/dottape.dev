import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { communityDB } from './helpers/community-db.mjs';
import { demos, nodes } from '../apps/docs/registry/pins.mjs';
import { aggregate } from '../apps/docs/observatory/buckets.mjs';
import { day } from '../apps/docs/observatory/properties.mjs';
import { collectAccounts, collectCatalog, definitions } from '../apps/docs/observatory/stocks.mjs';

const start = Date.parse('2026-12-20T00:00Z'), now = start + 300000;
const row = (metric,value) => ({metric,start,end:start+day,value});

test('identity aggregation is opt-in and cannot resample the same day', async () => {
  for (const [OBS_ACCOUNTS,since] of [[undefined,0],['true',0],['enabled',start],['enabled',now]]) {
    assert.deepEqual((await collectAccounts({env:{OBS_ACCOUNTS},now,since})).observations,[]);
  }
  await assert.rejects(collectAccounts({env:{OBS_ACCOUNTS:'enabled',OBS_THRESHOLD:'bad'},now}), /threshold/);
});

test('only rounded stocks leave identity, including after verification, provider linking and deletion', async t => {
  const { db, DB } = communityDB(t);
  const read = async (minimum=10) => (await collectAccounts({
    now, since:now-day, env:{DB,OBS_ACCOUNTS:'enabled',OBS_THRESHOLD:String(minimum)},
  })).observations;
  const insert = db.prepare('INSERT INTO user VALUES (?, ?, ?, ?, NULL, ?, ?)');
  function add(id, flag) {
    insert.run(String(id),'Private','private'+id+'@example.com',flag,now,now);
  }
  assert.deepEqual(await read(),[]);
  for (let i=0;i<9;i++) add(i,1);
  assert.deepEqual(await read(1),[]);
  for (let i=9;i<23;i++) add(i,0);
  const total = row('accounts_registered',20);
  assert.deepEqual(await read(),[total]);
  db.exec("UPDATE user SET emailVerified=1 WHERE id='9'");
  for (const provider of ['github','google']) {
    db.prepare('INSERT INTO account (id,accountId,providerId,userId,createdAt,updatedAt) VALUES (?,?,?,?,?,?)')
      .run(provider,'private',provider,'9',now,now);
  }
  const both = [total,row('accounts_email_verified',10)];
  assert.deepEqual(await read(),both);
  assert.deepEqual(await read(11),[total]);
  assert.deepEqual(await read(24),[]);
  db.exec("UPDATE user SET emailVerified=1 WHERE id IN ('10','11','12','13')");
  assert.deepEqual(await read(),[total]);
  db.exec("DELETE FROM user WHERE emailVerified=0");
  assert.deepEqual(await read(),[row('accounts_registered',10)]);
  const latest = { ...total,start:start+day,end:start+2*day,value:10 };
  assert.deepEqual(aggregate([latest,total],definitions),[{...latest,samples:2}]);
});

test('catalog counts one eligible edition across replicas and distinguishes observed zero from unavailable', async t => {
  const { db, DB } = communityDB(t);
  const read = async () => (await collectCatalog({env:{REGISTRY:DB},now})).observations;
  await assert.rejects(read(),/Catalog unavailable/);
  for (const name of ['catalog','managed']) {
    db.exec(readFileSync(new URL('./federation/'+name+'.sql',import.meta.url),'utf8'));
  }
  const empty = [row('catalog_public_tapes',0)];
  assert.deepEqual(await read(),empty);
  for (const {id,origin} of nodes) {
    db.prepare("INSERT INTO services (id,operator,purpose,origin,verified_until,health,sampled_at) VALUES (?, 'internal', 'node', ?, ?, 'ready', ?)")
      .run(id,origin,now+1,now);
  }
  const {edition,title,archive,bytes} = demos[0];
  db.prepare("INSERT INTO editions VALUES (?, ?, '0.1')").run(edition,title);
  db.prepare("INSERT INTO archives VALUES (?, ?, NULL, 'wav', ?, 0)").run(archive,edition,bytes);
  db.prepare("INSERT INTO replicas (node,archive,grant_until,revision,checked_at) SELECT id, ?, ?, 'revision', ? FROM services")
    .run(archive,now+1,now);
  assert.deepEqual(await read(),empty);
  db.prepare("INSERT INTO tracks VALUES (?, 'A', 1, 'opening', 'Intro')").run(edition);
  assert.deepEqual(await read(),[row('catalog_public_tapes',1)]);
  db.exec("UPDATE services SET health='degraded'");
  assert.deepEqual(await read(),empty);
});
