import assert from 'node:assert/strict';
import test from 'node:test';
import { collectRum, definitions } from '../apps/docs/observatory/rum.mjs';
import { day } from '../apps/docs/observatory/properties.mjs';

const env = {OBS_CF_TOKEN:'secret', OBS_CF_ACCOUNT_ID:'account', OBS_RUM_DOTTAPE:'zone-tag', OBS_RUM_UNSTREAM:'player-tag'};
const now = Date.parse('2027-01-01T22:10:00Z'), start = Date.parse('2026-12-31T00:00:00Z');
const pages = [{count:40,sum:{visits:20}}];
const vitals = [{count:12,quantiles:{largestContentfulPaintP75:3656000,interactionToNextPaintP75:185500,cumulativeLayoutShiftP75:0.012}}];
const response = data => Response.json({data:{viewer:{accounts:[data]}}});
function run(data, overrides={}) {
  return collectRum({property:{host:'dottape.dev'}, env, now, fetch:async()=>response(data), ...overrides});
}

test('browser data uses a closed UTC day, approved paths and a host-specific site tag',async()=>{
  for (const host of ['dottape.dev','stats.dottape.dev','community.dottape.dev','unstream.app']) {
    const result = await run(null,{property:{host}, fetch:async(url,options)=>{
      assert.equal(url,'https://api.cloudflare.com/client/v4/graphql');
      assert.equal(options.headers.Authorization,'Bearer secret');
      const {query,variables} = JSON.parse(options.body);
      assert.deepEqual(variables,{host,account:'account',site:host==='unstream.app'?'player-tag':'zone-tag',date:'2026-12-31'});
      assert.equal(query.match(/date:\$date,siteTag:\$site,requestHost:\$host,requestPath_in:/g)?.length,8);
      assert.doesNotMatch(query,/userAgent\b|refererPath|refererQuery|requestQuery|embed|claim|sign-in|\/ph\/|oauth/);
      assert.match(query,/page:rumPageloadEventsAdaptiveGroups.*sum \{ visits \} dimensions \{ requestPath \}/);
      assert.match(query,/referrer:rumPageloadEventsAdaptiveGroups.*refererHost_in:.*"github.com".*sum \{ visits \} dimensions \{ refererHost \}/);
      assert.equal(query.match(/refererHost_in/g)?.length,1);
      if (host==='dottape.dev') assert.match(query,/\/fr\/spec\/v0.2\//);
      else assert.equal(query.match(/requestPath_in:\["\/","\/it\/","\/fr\/","\/es\/"\]/g)?.length,8);
      return response({pages,vitals});
    }});
    assert.equal(result.partial,false);
    assert.deepEqual(Object.fromEntries(result.observations.map(r=>[r.metric,r.value])),{
      browser_page_views:40,browser_visits:20,browser_lcp_p75:3656,browser_inp_p75:185.5,browser_cls_p75:0.012,
    });
    for (const row of result.observations) {
      assert.deepEqual(row,{metric:row.metric,value:row.value,start,end:start+day});
      assert.equal(definitions[row.metric].quality,'sampled');
      assert.equal(definitions[row.metric].aggregation,row.metric.endsWith('_p75')?'last':'sum');
    }
  }
});

test('missing and small samples do not become zero, negative vitals are unavailable',async()=>{
  for (const data of [{pages:[],vitals:[]},{pages:[{count:9,sum:{visits:4}}],vitals:[{...vitals[0],count:9}]}]) {
    assert.deepEqual(await run(data),{observations:[],partial:true});
  }
  const limited = await run({pages,vitals},{env:{...env,OBS_THRESHOLD:30}});
  assert.deepEqual(limited.observations.map(r=>r.metric),['browser_page_views']);
  for (const visits of [8,31,42,null]) {
    const result = await run({pages:[{count:40,sum:{visits}}],vitals:[{count:10,quantiles:{interactionToNextPaintP75:-1,cumulativeLayoutShiftP75:0}}]});
    assert.deepEqual(result.observations.map(r=>r.value),[40,0]);
    assert.ok(result.partial);
  }
});

test('denied hosts, missing configuration, provider errors and ambiguous groups fail closed',async()=>{
  let called = false;
  const fetch = async()=> {called=true;return response({pages,vitals});};
  for (const host of ['auth.dottape.dev','account.dottape.dev','preview.dottape.dev','dottape.dev.invalid']) {
    await assert.rejects(run(null,{property:{host},fetch}),/configuration/);
  }
  await assert.rejects(run(null,{env:{...env,OBS_RUM_DOTTAPE:undefined},fetch}),/configuration/);
  assert.equal(called,false);
  await assert.rejects(run({pages:[...pages,...pages],vitals}),/Invalid browser/);
  await assert.rejects(run({pages,vitals:[{count:-1}]}),/Invalid browser/);
  await assert.rejects(run(null,{fetch:async()=>Response.json({errors:[{message:'secret'}]})}),/statistics unavailable/);
});

const group = (name,values) => values.map(([value,count])=>({dimensions:{[name]:value},count}));
test('only independent complete browser families survive, with closed labels',async()=>{
  const data = {pages,vitals,
    device:group('deviceType',[['desktop',20],['mobile',20]]),
    browser:group('userAgentBrowser',[['Chrome',19],['Safari',21]]),
    os:group('userAgentOS',[['iOS',40]]),
    country:group('countryName',[['IT',30],['FR',10]]),
  };
  const slices = async overrides=>(await run({...data,...overrides})).observations.filter(o=>o.dimensions);
  const valid = await slices({});
  assert.ok(valid.every(o=>o.metric==='browser_page_views' && Object.keys(o.dimensions).length===1));
  assert.deepEqual(valid.map(o=>o.dimensions),[{device:'desktop'},{device:'mobile'},{browser:'chrome'},
    {browser:'safari'},{os:'ios'},{country:'IT'},{country:'FR'}]);
  for (const country of [
    group('countryName',[['IT',31],['FR',9]]),group('countryName',[['IT',39]]),
    group('countryName',[['IT',20],['IT',20]]),group('countryName',[['private',40]]),
    Array(256).fill({count:10,dimensions:{countryName:'IT'}}),null,
  ]) {
    assert.deepEqual(await slices({country}),valid.slice(0,5));
  }
  assert.equal((await slices({browser:group('userAgentBrowser',[['Chrome 100.1',40]])})).length,5);
});

test('denied optional GraphQL fields retry once with the same scope and totals only',async()=>{
  const calls = [];
  const result = await run(null,{fetch:async(url,options)=>{
    calls.push(JSON.parse(options.body));
    return calls.length===1 ? Response.json({errors:[{message:'no dimension access'}]}) : response({pages,vitals});
  }});
  assert.equal(calls.length,2);
  assert.deepEqual(calls[0].variables,calls[1].variables);
  for (const field of ['deviceType','userAgentBrowser','userAgentOS','countryName']) assert.ok(calls[0].query.includes(field));
  assert.doesNotMatch(calls[1].query,/dimensions/);
  assert.equal(result.observations.length,5);
  assert.equal(result.partial,true);
});

const entries = (key,values)=>values.map(([value,visits])=>({dimensions:{[key]:value},sum:{visits}}));
test('entries use visit sums with one approved host or landing path per row',async()=>{
  const page = entries('requestPath',[['/',10],['/it/spec/v0.2/',10],['/es/',0]]);
  const referrer = entries('refererHost',[['www.github.com',10],['github.com',10]]);
  const slices = async property=>(await run({pages,vitals,page,referrer},{property})).observations.filter(o=>o.dimensions);
  const valid = await slices({host:'dottape.dev'});
  assert.deepEqual(valid.map(r=>[r.dimensions,r.value]),[[{page:'/'},10],[{page:'/it/spec/v0.2/'},10],[{referrer:'github.com'},20]]);
  assert.ok(valid.every(o=>o.metric==='browser_visits'));
  assert.deepEqual(await slices({host:'studio.dottape.dev'}),valid.slice(-1));
});

test('suppress every entry in an unsafe family, including filtered residuals and withheld totals',async()=>{
  const page = entries('requestPath',[['/',20]]);
  const referrer = entries('refererHost',[['github.com',20]]);
  const slices = async overrides=>(await run({pages,vitals,page,referrer,...overrides})).observations.filter(o=>o.dimensions);
  for (const bad of [[['/',11],['/it/',9]],[['/',19]],[['/private/',20]],[['/?id=1',20]],[['/',10],['/',10]],[['/',20.1]],[['/',null]]]) {
    assert.deepEqual((await slices({page:entries('requestPath',bad)})).map(o=>o.dimensions),[{referrer:'github.com'}]);
  }
  for (const bad of [[['github.com',17]],[['github.com',10],['',10]],[['unknown.example',20]],[['github.com/profile',20]],[['person@github.com',20]]]) {
    assert.deepEqual((await slices({referrer:entries('refererHost',bad)})).map(o=>o.dimensions),[{page:'/'}]);
  }
  assert.deepEqual(await slices({pages:[{count:24,sum:{visits:20}}]}),[]);
});
