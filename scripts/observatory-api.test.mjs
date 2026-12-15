import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { communityDB } from './helpers/community-db.mjs';
import { observatory } from '../apps/docs/observatory/api.mjs';
import { boundedFetch, execute } from '../apps/docs/observatory/scheduler.mjs';
import { networkResults } from '../apps/docs/observatory/network.mjs';
import { byProperty, hour, minute, day } from '../apps/docs/observatory/properties.mjs';
import { definitions } from '../apps/docs/observatory/model.mjs';
import { rollup } from '../apps/docs/observatory/buckets.mjs';

const now = Date.parse('2026-12-15T12:05Z');
function setup(t) {
  const {db,DB} = communityDB(t);
  db.exec(readFileSync('scripts/federation/observatory.sql','utf8'));
  const env = {REGISTRY:DB,OBS_CF_TOKEN:'private-secret',OBS_GITHUB_TOKEN:'private-repo'};
  const get = (path,options,time=now) => observatory(new Request('https://dottape.dev/api/analytics/v1/'+path,options),env,null,time);
  const observe = (time,state) => execute(env,'network',byProperty.get('dottape'),time,
    async ()=>networkResults([{id:'dottape',latency:41,verified:[],failures:0,state}],time).get('dottape'));
  return {env,get,db,observe};
}

test('read-only public contracts, empty providers, format validation and per-resource budget', async t=>{
  const {env,get} = setup(t);
  const spec = await (await get('openapi.json')).json();
  assert.equal(Object.keys(spec.paths).length,12);
  t.mock.method(globalThis,'fetch',async()=>{ throw new Error('Offline'); });
  for (const route of Object.keys(spec.paths)) {
    const path = route.split('/').pop();
    const res = await get(path);
    assert.equal(res.status,200,path);
    assert.equal(res.headers.has('Set-Cookie'),false);
    assert.match(res.headers.get('Cache-Control'),/must-revalidate/);
    const body = await res.text();
    assert.doesNotMatch(body,/private-secret|private-repo|zoneKey|OBS_|dottape-demo-node|\.unstream\.app\/admin/);
    assert.deepEqual(JSON.parse(body).rows,[]);
    const check = await get(path,{headers:{'If-None-Match':res.headers.get('ETag')}});
    assert.equal(check.status,304);
    const compressed = await get(path,{headers:{'If-None-Match':'"prior", W/'+res.headers.get('ETag')}});
    assert.equal(compressed.status,304);
    assert.equal((await get(path,{headers:{'If-None-Match':'"different"'}})).status,200);
    assert.equal(await (await get(path,{method:'HEAD'})).text(),'');
  }
  for (const query of ['country=IT','period=all&period=24h','property=studio%27','metric=constructor','period=all&granularity=hour','metric=github_stars','format=xml']) {
    assert.equal((await get('network?'+query)).status,400,query);
  }
  assert.equal((await get('collect')).status,404);
  assert.equal((await get('music',{method:'POST'})).status,405);
  env.OBS_LIMIT = {limit:({key})=>{assert.equal(key,'github'); return {success:false};}};
  assert.equal((await get('github')).status,429);
});

test('one claim, no missed-check penalty, dated outage, unrolled tail, stale data and exact exports', async t=>{
  const {env,db,get,observe} = setup(t);
  await Promise.all([observe(now-hour,'unreachable'),observe(now-hour,'ready')]);
  await rollup(env.REGISTRY,definitions,now);
  await observe(now,'ready');
  assert.equal(db.prepare("SELECT count(*) n FROM obs_buckets WHERE grain='raw'").get().n,2);
  for(const period of ['24h','7d','30d','90d','1y','all']) {
    const data = await (await get('network?period='+period)).json();
    assert.equal(data.incidents[0].status,'recovered');
    assert.equal(data.incidents[0].start,now-hour);
    assert.equal(data.uptime[0].percent,50);
    assert.equal(data.uptime[0].samples,2);
  }
  const csv = await (await get('network?format=csv&metric=network_latency')).text();
  assert.match(csv,/network_latency/);
  assert.doesNotMatch(csv,/network_availability/);
  const text = await (await get('network?format=openmetrics')).text();
  assert.match(text,/dottape_obs_network_availability\{property="dottape",source="network"\} 100/);
  assert.match(text,/# EOF\n$/);
  const stale = await (await get('network?property=dottape',{},now+hour)).json();
  assert.equal(stale.availability,'stale');
  assert.ok(stale.rows.every(r=>r.availability==='stale'));
});

test('scheduler bounds outbound traffic, isolates a provider failure and backs off without retaining error details', async t=>{
  const {db,env,observe,get} = setup(t);
  const transport = boundedFetch(async (url,options)=>{
    assert.equal(options.redirect,'manual');
    return new Response('private failure',{status:429,headers:{'Retry-After':'3600'}});
  });
  await assert.rejects(transport('https://invalid.example/'),/Rejected/);
  let calls = 0;
  const run = async () => {calls++;return transport('https://api.github.com/');};
  await execute(env,'github',byProperty.get('standard'),now,run);
  await execute(env,'github',byProperty.get('standard'),now+5*minute,run);
  assert.equal(calls,1);
  const job = db.prepare('SELECT * FROM obs_jobs').get();
  assert.equal(job.state,'limited');
  assert.ok(job.due>=now+hour);
  assert.doesNotMatch(JSON.stringify(job),/private/);
  await observe(now,'ready');
  const body = await (await get('overview')).json();
  assert.equal(body.availability,'partial');
  assert.ok(body.rows.length);
});

test('complete daily traffic windows are replaced on replay and uniques never sum',async t=>{
  const {env,get} = setup(t);
  const start = Math.floor(now/day)*day;
  const run = async ()=>({observations:[1,2].flatMap(n=>['github_views','github_unique_visitors'].map(metric=>({
    metric,start:start-day*n,end:start-day*(n-1),value:n*10,
  })))});
  for (const time of [now-7*hour,now]) await execute(env,'github-traffic',byProperty.get('standard'),time,run);
  await execute(env,'github-traffic',byProperty.get('standard'),now+7*hour,async()=>({
    partial:true,observations:[{metric:'github_views',value:15,start:start-day,end:start}],
  }));
  await rollup(env.REGISTRY,definitions,now);
  const data = await (await get('github?period=all')).json();
  assert.equal(data.rows.find(r=>r.metric==='github_views').value,35);
  assert.equal(data.rows.find(r=>r.metric==='github_unique_visitors').value,10);
});

test('zone history keeps daily unique visitors separate from additive page views and host visits', async t=>{
  const {env,get} = setup(t);
  env.OBS_ZONE_DOTTAPE='example-zone';
  const property=byProperty.get('zone-dottape');
  const { collectZone } = await import('../apps/docs/observatory/zone.mjs');
  const transport=async (_,init)=>{
    assert.equal(JSON.parse(init.body).variables.zone,'example-zone');
    const days=[12,13,14].map(n=>({dimensions:{date:'2026-12-'+n},uniq:{uniques:n},sum:{pageViews:2*n}}));
    return Response.json({data:{viewer:{zones:[{days}]}}});
  };
  await execute(env,'cloudflare-zone',property,now,collectZone,transport);
  const daily=await (await get('web?period=7d')).json();
  assert.equal(daily.rows.length,6);
  assert.ok(daily.rows.every(r=>r.property===property.id && r.end-r.start===day));
  const monthly=await (await get('web?period=all')).json();
  assert.equal(monthly.rows.find(r=>r.metric==='zone_unique_visitors').value,14);
  assert.equal(monthly.rows.find(r=>r.metric==='zone_page_views').value,78);
  const host=await (await get('web?period=7d&property=docs')).json();
  assert.equal(host.rows.length,0);
  await assert.rejects(collectZone({env,property,now,fetch:async()=>Response.json({errors:[{}]})}));
  await assert.rejects(collectZone({env,property,now,fetch:async()=>Response.json({data:{viewer:{zones:[{days:[{dimensions:{date:'2026-12-15'}}]}]}}})}));
});

test('three five-minute ticks can reach every configured host, script and zone', async t=>{
  const {dispatch} = await import('../apps/docs/observatory/scheduler.mjs');
  const {env,db} = setup(t);
  Object.assign(env,{OBS_ZONE_DOTTAPE:'dt',OBS_ZONE_UNSTREAM:'us',OBS_CF_ACCOUNT_ID:'account'});
  const limited = async () => new Response(null,{status:429});
  for (let i=0;i<3;i++) await dispatch(env,[],now+5*i*minute,limited);
  const jobs = db.prepare("SELECT property FROM obs_jobs WHERE source LIKE 'cloudflare-%'").all().map(row=>row.property);
  for (const p of byProperty.values()) {
    if (p.sources.some(s=>s.startsWith('cloudflare-'))) assert.ok(jobs.includes(p.id),p.id);
  }
});
