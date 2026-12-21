import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { communityDB } from './helpers/community-db.mjs';
import { observatory, observatoryRoutes } from '../apps/api/observatory/api.mjs';
import { boundedFetch, execute } from '../apps/api/observatory/scheduler.mjs';
import { networkResults } from '../apps/api/observatory/network.mjs';
import { byProperty, hour, minute, day } from '../apps/api/observatory/properties.mjs';
import { definitions } from '../apps/api/observatory/model.mjs';
import { rollup } from '../apps/api/observatory/buckets.mjs';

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
  assert.equal(spec.openapi,'3.1.0');
  assert.deepEqual(spec.servers,[{url:'https://stats.dottape.dev'}]);
  assert.equal(Object.keys(spec.paths).length,18);
  assert.deepEqual(Object.keys(spec.paths).sort(),observatoryRoutes.map(route=>route.path).sort());
  assert.equal((await get('openapi.json?format=json')).status,400);
  assert.equal((await get('community?period=24h')).status,400);
  for (const route of observatoryRoutes) {
    const operation = spec.paths[route.path].get;
    assert.equal(operation.operationId,route.path.split('/').pop());
    assert.deepEqual(operation.parameters.map(p=>p.name).sort(),route.operationId==='community'
      ? ['format'] : ['format','granularity','metric','period','property','source']);
    assert.deepEqual(Object.keys(operation.responses).sort(),['200','304','400','429','503']);
    assert.deepEqual(operation.parameters.find(p=>p.name==='format').schema.enum,['json','csv','openmetrics']);
  }
  t.mock.method(globalThis,'fetch',async()=>{ throw new Error('Offline'); });
  for (const route of Object.keys(spec.paths)) {
    const path = route.split('/').pop();
    const res = await get(path);
    assert.equal(res.status,200,path);
    assert.equal(res.headers.has('Set-Cookie'),false);
    assert.match(res.headers.get('Cache-Control'),/must-revalidate/);
    const body = await res.text();
    assert.doesNotMatch(body,/private-secret|private-repo|zoneKey|OBS_|dottape-demo-node|\.unstream\.app\/admin/);
    const snapshot = observatoryRoutes.find(r=>r.path===route).responses[200].content['application/json'].schema;
    assert.deepEqual(snapshot.parse(JSON.parse(body)).rows,[]);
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
  const network = observatoryRoutes.find(r=>r.operationId==='network');
  const snapshot = network.responses[200].content['application/json'].schema;
  for(const period of ['24h','7d','30d','90d','1y','all']) {
    const data = snapshot.parse(await (await get('network?period='+period)).json());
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

test('zone history keeps daily unique IP addresses separate from additive page views and host visits', async t=>{
  const {env,get} = setup(t);
  env.OBS_ZONE_DOTTAPE='example-zone';
  const property=byProperty.get('zone-dottape');
  const { collectZone } = await import('../apps/api/observatory/zone.mjs');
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
  const {dispatch} = await import('../apps/api/observatory/scheduler.mjs');
  const {env,db} = setup(t);
  Object.assign(env,{OBS_ZONE_DOTTAPE:'dt',OBS_ZONE_UNSTREAM:'us',OBS_CF_ACCOUNT_ID:'account'});
  const limited = async () => new Response(null,{status:429});
  for (let i=0;i<3;i++) await dispatch(env,[],now+5*i*minute,limited);
  const jobs = db.prepare("SELECT property FROM obs_jobs WHERE source LIKE 'cloudflare-%'").all().map(row=>row.property);
  for (const p of byProperty.values()) {
    if (p.sources.some(s=>s.startsWith('cloudflare-'))) assert.ok(jobs.includes(p.id),p.id);
  }
});

test('v4 publishes the latest stock, separates sources, and omits unavailable browser values',async t=>{
  const {env,get} = setup(t);
  const start = Math.floor(now/day)*day;
  for (const [offset,value] of [[-1,70],[0,40]]) {
    await execute(env,'accounts',byProperty.get('accounts'),start+offset*day,async()=>({
      observations:[{metric:'accounts_registered',start:start+offset*day,end:start+(offset+1)*day,value}],
    }));
  }
  const report = await (await get('ecosystem?period=all&source=accounts')).json();
  assert.equal(report.methodologyVersion,4);
  assert.deepEqual(report.rows.map(r=>r.value),[40]);
  assert.deepEqual(report.health.map(h=>h.source),['accounts']);
  assert.ok(report.metrics.every(m=>m.aggregation==='last'));
  assert.equal(report.metrics.find(m=>m.id==='accounts_registered').lastObservationInReport,start);
  const browser = await (await get('audience?property=docs')).json();
  assert.equal(browser.end,start);
  assert.equal(browser.availability,'unavailable');
  assert.deepEqual(browser.rows,[]);
  for (const path of ['audience?granularity=hour','audience?source=cloudflare-http','bots?property=accounts',
    'web?source=browser','ecosystem?source=accounts&property=catalog','ecosystem?source=accounts&source=catalog']) {
    assert.equal((await get(path)).status,400,path);
  }
  const registry = await (await get('methodology')).json();
  const ip = registry.metrics.find(m=>m.id==='zone_unique_visitors');
  assert.equal(ip.unit,'IP addresses');
  assert.equal(ip.measure,'distinct');
  assert.equal(ip.aggregation,'last');
  for (const m of registry.metrics) {
    for (const key of ['domain','coverage','displayName','sampling','publication','privacy','products','dimensions','methodologyVersion']) {
      assert.ok(m[key],m.id+' '+key);
    }
    assert.ok(registry.sources.find(p=>p.id===m.source).supportedMetrics.includes(m.id));
  }
  const directory = await (await get('ecosystem')).json();
  assert.ok(directory.implementations.every(i=>['experimental','self-reported'].includes(i.status)));
});

test('bot shares compose by classified request volume and private weights stay out of exports',async t=>{
  const {env,get} = setup(t);
  const hourStart = Math.floor((now-hour)/hour)*hour;
  const readings = [[100,10],[0,90]].map(([value,weight],i)=>({
    metric:'bot_share',value,weight,start:hourStart+i*15*minute,end:hourStart+(i+1)*15*minute,
  }));
  await execute(env,'cloudflare-http',byProperty.get('docs'),now,async()=>({observations:readings}));
  for (const grain of ['hour','day','month']) {
    const data = await (await get('bots?granularity='+grain)).json();
    assert.equal(data.rows[0].value,10);
    assert.equal(data.rows[0].quality,'sampled');
    assert.equal('weight' in data.rows[0],false);
    await rollup(env.REGISTRY,definitions,now);
  }
  const http = await (await get('web')).json();
  assert.equal(http.rows.length,0);
});

test('24h zone overview uses the same completed UTC day as Web',async t=>{
  const {env,get} = setup(t);
  const end = Math.floor(now/day)*day;
  await execute(env,'cloudflare-zone',byProperty.get('zone-dottape'),now,async()=>({
    observations:[{metric:'zone_unique_visitors',value:15,start:end-day,end}],
  }));
  for (const resource of ['overview','web']) {
    const data = await (await get(resource+'?period=24h&property=zone-dottape')).json();
    assert.equal(data.end,end);
    assert.deepEqual(data.rows.map(r=>r.value),[15]);
  }
});

test('withheld verified stock retains its own collection timestamp across monthly compaction',async t=>{
  const {env,get} = setup(t);
  const first = Date.parse('2026-11-29T00:00Z');
  for(const start of [first,first+day]) {
    const metrics = start===first ? ['accounts_registered','accounts_email_verified'] : ['accounts_registered'];
    await execute(env,'accounts',byProperty.get('accounts'),start,async()=>({
      observations:metrics.map((metric,i)=>({metric,value:i ? 10 : 30,start,end:start+day})),
    }));
  }
  async function check() {
    const body = await (await get('ecosystem?period=all&source=accounts')).json();
    assert.equal(body.rows.find(r=>r.metric==='accounts_email_verified').collectedAt,first);
    assert.equal(body.rows.find(r=>r.metric==='accounts_registered').collectedAt,first+day);
  }
  await check();
  await rollup(env.REGISTRY,definitions,now);
  await check();
});

test('format adoption only reuses qualifying public documents from the docs host',async t=>{
  const {env,get}=setup(t);
  for (const id of ['docs','player']) {
    await execute(env,'cloudflare-http',byProperty.get(id),now,async()=>({
      observations:['/spec/v0.2/','/it/spec/v0.1/','/playground/','/privacy/','/spec/?private'].map(page=>({
        metric:'http_top_pages',start:now-hour,end:now,value:18,dimensions:{page},
      })),
    }));
  }
  const body = await (await get('adoption?period=7d&source=cloudflare-http')).json();
  assert.deepEqual(body.rows.map(r=>r.dimensions.page),['/spec/v0.2/','/it/spec/v0.1/','/playground/']);
  assert.ok(body.rows.every(r=>r.property==='docs' && r.unit==='requests'));
});

test('24h stock windows use the time of collection across UTC midnight',async t=>{
  const {env,get}=setup(t);
  const midnight = Math.floor(now/day)*day, collected = midnight - 5*minute;
  await execute(env,'catalog',byProperty.get('catalog'),collected,async()=>({
    observations:[{metric:'catalog_public_tapes',start:midnight-day,end:midnight,value:3}],
  }));
  for (const resource of ['ecosystem','overview?property=catalog','overview']) {
    const data=await (await get(resource,{},midnight+minute)).json();
    assert.equal(data.rows.find(r=>r.metric==='catalog_public_tapes')?.collectedAt,collected,resource);
    const expired=await (await get(resource,{},collected+day+minute)).json();
    assert.equal(expired.rows.some(r=>r.metric==='catalog_public_tapes'),false);
  }
});

test('audience uses seven complete days and acquisition only exposes referral groups',async t=>{
  const {env,get}=setup(t);
  const end = Math.floor(now/day)*day, start = end-7*day;
  const entry = {metric:'browser_visits',value:20,start,end:start+day};
  await execute(env,'browser',byProperty.get('docs'),start+day,async()=>({
    observations:[entry,{...entry,dimensions:{page:'/spec/'}},{...entry,dimensions:{referrer:'github.com'}}],
  }));
  const audience = await (await get('audience?period=7d')).json();
  assert.equal(audience.start,start);
  assert.equal(audience.end,end);
  assert.equal(audience.rows.length,3);
  const data = await (await get('acquisition?source=browser&period=7d')).json();
  assert.deepEqual(data.rows.map(r=>[r.dimensions,r.channel]),[[{referrer:'github.com'},'github']]);
  assert.equal((await get('bots?metric=bot_top_pages&property=studio')).status,400);
});

test('all seven browser hosts can bootstrap together, with at most two concurrent reads and one success per day',async t=>{
  const {dispatch} = await import('../apps/api/observatory/scheduler.mjs');
  const {env,db} = setup(t);
  Object.assign(env,{OBS_CF_ACCOUNT_ID:'account',OBS_RUM_DOTTAPE:'docs',OBS_RUM_UNSTREAM:'player'});
  let active=0, peak=0;
  const hosts=[];
  const request = async (url,init)=>{
    const params = init?.body && typeof init.body==='string' && init.body.startsWith('{') && JSON.parse(init.body);
    if (!params?.variables?.site) return new Response(null,{status:429});
    hosts.push(params.variables.host);
    peak=Math.max(peak,++active);
    await new Promise(resolve=>setImmediate(resolve));
    active--;
    return Response.json({data:{viewer:{accounts:[{pages:[],vitals:[]}]}}});
  };
  await dispatch(env,[],now,request);
  assert.equal(new Set(hosts).size,7);
  assert.ok(peak<=2);
  assert.equal(db.prepare("SELECT count(*) n FROM obs_jobs WHERE source='browser' AND success IS NOT NULL").get().n,7);
  await dispatch(env,[],now+5*minute,request);
  assert.equal(hosts.length,7);
});

test('mixed reports preserve the same closed UTC browser days when filters change',async t=>{
  const {env,get}=setup(t);
  const end=Math.floor(now/day)*day;
  for(let i=7;i>0;i--) {
    const start=end-i*day;
    const entry={metric:'browser_visits',value:21,start,end:start+day};
    await execute(env,'browser',byProperty.get('docs'),start+day,async()=>({
      observations:[entry,{...entry,dimensions:{referrer:'github.com'}}],
    }));
  }
  for(const [period,n] of [['24h',1],['7d',7]]) {
    for(const section of ['overview','acquisition']) {
      const read=async filter=>(await get(section+'?period='+period+filter)).json();
      const mixed=await read(''), scoped=await read('&source=browser');
      const entries=mixed.rows.filter(r=>r.source==='browser');
      assert.equal(entries.length,n);
      assert.deepEqual(entries,scoped.rows);
      assert.equal(mixed.sourceWindows.browser.start,end-n*day);
      assert.equal(mixed.sourceWindows.browser.end,end);
    }
  }
});

test('editorial milestones have UTC dates and never enter measured series',async t=>{
  const {get}=setup(t);
  const report=await (await get('overview?period=7d')).json();
  assert.deepEqual(report.milestones.map(m=>m.id),['prototype-core-0.2']);
  assert.deepEqual(report.rows,[]);
  assert.equal((await (await get('overview?property=docs')).json()).milestones,undefined);
  assert.doesNotMatch(await (await get('ecosystem?format=csv')).text(),/prototype-core/);
});

test('only delayed and rounded eligible tool and listening estimates reach public reports',async t=>{
  const {get,env}=setup(t);
  const {collectPublicEvents}=await import('../apps/api/observatory/analytics-engine.mjs');
  const end=Math.floor(now/day)*day-day;
  const cell=(event,product,policy,estimate)=>({blob1:event,blob2:product,blob3:'web',blob4:'web',double2:policy,samples:'10',estimate});
  const data=[cell('tape_completed','unstream',1,'27'),cell('audio_playback_error','unstream',0,'50'),
    cell('tape_export_succeeded','studio',0,'31'),cell('tape_export_failed','studio',0,'12')];
  Object.assign(env,{TELEMETRY_ENV:'production',TELEMETRY_PRODUCTION:{},TELEMETRY_READ_DATASET:'fixture',
    OBS_CF_ACCOUNT_ID:'b'.repeat(32),TELEMETRY_READ_FROM:'2026-12-11'});
  await execute(env,'events',byProperty.get('opt-in'),now,collectPublicEvents,async()=>Response.json({rows:data.length,data}));
  for (const [section,metric,value] of [['listening','tape_completed',20],['adoption','tape_export_succeeded',30]]) {
    const report=await (await get(section+'?source=events&period=24h')).json();
    assert.equal(report.rows.length,1);
    const row=report.rows[0];
    assert.deepEqual([row.metric,row.value,row.start,row.end,row.quality],[metric,value,end-day,end,'estimated']);
    assert.equal(report.sourceWindows.events.end,end);
    assert.deepEqual(row.dimensions,{});
    const csv=await (await get(section+'?source=events&format=csv')).text();
    assert.ok(csv.includes(metric));
    assert.doesNotMatch(csv,/tape_export_failed|audio_playback_error|app_store|fixture/);
  }
  assert.equal((await get('listening?property=accounts')).status,400);
  assert.equal((await get('listening?metric=tape_export_succeeded')).status,400);
  const overview=await (await get('overview?period=7d')).json();
  assert.equal(overview.rows.filter(r=>r.source==='events').length,2);
});

test('successful checks can withhold all data and retain the actual UTC reporting day', async t=>{
  const {env,get,db} = setup(t);
  const read = async () => (await (await get('overview')).json()).health;
  assert.equal((await read()).find(h=>h.source==='events').checkStatus,'unavailable');
  Object.assign(env,{TELEMETRY_ENV:'production',TELEMETRY_PRODUCTION:{},TELEMETRY_READ_DATASET:'test',
    OBS_CF_ACCOUNT_ID:'a'.repeat(32),TELEMETRY_READ_FROM:'2026-12-15'});
  const pending = (await read()).find(h=>h.source==='events');
  assert.equal(pending.checkStatus,'pending');
  assert.equal(pending.firstCheckAt,Date.parse('2026-12-17'));
  const insert = db.prepare('INSERT INTO obs_jobs(source,property,attempted,success,due,state) VALUES(?,?,?,?,?,?)');
  const previous = Date.parse('2026-12-14T23:55:00Z');
  insert.run('browser','docs',previous,previous,previous+day,'insufficient_data');
  insert.run('accounts','accounts',now,now,now+day,'insufficient_data');
  insert.run('browser','player',now,now,now+day,'partial');
  const checks=await read();
  assert.deepEqual(checks.find(h=>h.source==='browser' && h.property==='docs'),
    {source:'browser',property:'docs',lastSuccess:previous,availability:'insufficient_data',checkStatus:'succeeded',reportDay:'2026-12-13'});
  assert.equal(checks.find(h=>h.source==='accounts').reportDay,'2026-12-15');
  assert.equal(checks.find(h=>h.source==='browser' && h.property==='player').checkStatus,'succeeded');
  env.TELEMETRY_READ_FROM='2026-12-12';
  insert.run('events','opt-in',now,now,now+day,'available');
  assert.equal((await read()).find(h=>h.source==='events').reportDay,'2026-12-13');
  for (const [state,status] of [['limited','failed'],['failed','failed'],['running','running'],['unknown','unavailable']]) {
    db.prepare("UPDATE obs_jobs SET state=? WHERE source='events'").run(state);
    const item = (await read()).find(h=>h.source==='events');
    assert.equal(item.checkStatus,status);
    assert.equal(item.lastSuccess,now);
  }
  const stale=(await (await get('overview',{},now+4*day)).json()).health;
  assert.equal(stale.find(h=>h.source==='accounts').checkStatus,'stale');
});
