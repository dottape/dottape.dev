import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { communityDB } from './helpers/community-db.mjs';
import { label, publicIncident, sanitize } from '../apps/docs/observatory/privacy.mjs';
import { aggregate, statements, rollup } from '../apps/docs/observatory/buckets.mjs';
import { networkResults } from '../apps/docs/observatory/network.mjs';

const schema = readFileSync('scripts/federation/observatory.sql','utf8');
const definitions = { total:{source:'example',quality:'exact',aggregation:'sum'}, users:{source:'example',quality:'exact',aggregation:'last'} };
const at = Date.parse('2026-12-15T12:00Z');
const sample = (value, dimensions = {}, start = at) => ({metric:'total',start,end:start+300000,value,dimensions});

test('isolate single public breakdowns, remove residuals and refuse impossible values', () => {
  const clean = rows => sanitize(rows,'example',definitions);
  assert.deepEqual(clean([sample(0)])[0].value,0);
  assert.throws(() => clean([sample(null)]));
  assert.throws(() => clean([sample(10,{country:'US',route:'/'})]));
  assert.throws(() => clean([sample(Infinity)]));
  assert.equal(clean([sample(100),sample(99,{country:'IT'}),sample(1,{country:'GB'})]).length,1);
  assert.equal(clean([sample(10,{country:'IT'}),sample(10,{country:'ES'})]).length,2);
  assert.equal(clean([sample(99,{private:'secret'})]).length,0);
  assert.equal(label('route','/fr/rfcs/secret?token=hidden'),'/rfcs');
  assert.equal(label('route','/admin/session'),null);
  assert.equal(label('referrer','https://github.com/x?q=y'),'github.com');
  assert.equal(label('referrer','private.example'),null);
  assert.equal(label('referrer','127.0.0.1'),null);
  assert.equal(publicIncident('github',{id:'event',title:'<script>',status:'resolved',kind:'incident',start:at,end:at,updated:at,url:'javascript:x'}).title,'incident');
});

test('availability excludes absent probes and composes percentiles from histograms', () => {
  const check = (latency,state) => networkResults([undefined,{id:'dottape',latency,state,verified:[],failures:0}],at);
  const a = check(35,'ready'), b = check(450,'unreachable');
  assert.equal(a.has('unstream'),false);
  assert.equal(a.get('network').partial,true);
  const rows = [...a.get('dottape').observations,...b.get('dottape').observations];
  const defs = { network_availability:{aggregation:'mean'}, network_latency:{aggregation:'mean'},
    network_latency_p95:{aggregation:'p95'},network_failures:{aggregation:'sum'},network_replicas:{aggregation:'last'} };
  const joined = aggregate(rows,defs);
  assert.equal(joined.find(r => r.metric==='network_availability').value,50);
  assert.equal(joined.find(r => r.metric==='network_latency_p95').value,500);
  assert.equal(aggregate([joined[2],joined[2]],defs)[0].samples,4);
});

test('replayable migration, idempotent corrections and non-additive uniques', async t => {
  const {db,DB} = communityDB(t);
  db.exec(schema);
  const defs = Object.fromEntries(Object.entries(definitions).map(([k,v]) => [k,{...v,source:'network'}]));
  function write(time,amount) {
    const row = sample(amount,{},time);
    DB.batch(statements(DB,'network','network',{observations:[row,{...row,metric:'users'}]},defs,time));
  }
  write(at,1); write(at,1); db.exec(schema);
  write(at+300000,3);
  assert.equal(db.prepare('SELECT count(*) n FROM obs_buckets').get().n,2);
  const totals = () => JSON.parse(db.prepare("SELECT payload FROM obs_buckets WHERE grain='month'").get().payload).map(r => r.value);
  const now = Date.parse('2027-01-02T00:00Z');
  await rollup(DB,defs,now);
  assert.deepEqual(totals(),[4,3]);
  write(at,7);
  await rollup(DB,defs,now);
  assert.deepEqual(totals(),[10,3]);
  await rollup(DB,defs,now);
  assert.deepEqual(totals(),[10,3]);
});
