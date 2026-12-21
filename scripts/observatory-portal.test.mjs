import { assertNoElements } from './helpers/markup.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { renderObservatory, reportQuery } from '../apps/docs/portals/observatory.mjs';
import { copy, localDefinition, metricName } from '../apps/docs/portals/observatory-labels.mjs';
import { definitions } from '../apps/docs/observatory/model.mjs';
import worker from '../apps/docs/portals/worker.mjs';

const origin = 'https://stats.dottape.dev';
const now = Date.parse('2026-12-15T12:00Z');
const hour = 3600000;
const metric = { id:'http_requests', unit:'requests', quality:'sampled', source:'cloudflare-http',
  aggregation:'sum', description:'Requests received at the edge.' };
const fixture = {
  generatedAt:now, period:'24h', periods:['24h','7d'], granularities:['auto','hour'], availability:'partial',
  properties:[{id:'docs',name:'dottape.dev'}], metrics:[metric], sources:[{id:metric.source,name:'Cloudflare HTTP',interval:900}],
  health:[{property:'docs',source:metric.source,availability:'stale',lastSuccess:now-hour}],
  rows:[0,1,3].map((n,i) => ({property:'docs',metric:metric.id,source:metric.source,unit:metric.unit,
    value:[0,28,12][i],quality:'sampled',start:now+(n-4)*hour,end:now+(n-3)*hour,dimensions:{},
    collectedAt:now,publishedAt:now,availability:'partial',completeness:0.75})),
  limitations:['Only published aggregates.'], incidents:[],
};
const requestUrl = (section='web') => new URL(origin + '/?section=' + section + '&property=docs&metric=http_requests&extra=private');
const render = (snapshot=fixture, lang='en', section='web') => renderObservatory({lang,url:requestUrl(section),snapshot});

test('server-rendered observatory preserves measured zero, gaps and exact data in four languages', () => {
  for (const [lang,t] of Object.entries(copy)) {
    const page = render(fixture,lang);
    for (const text of [...t.sections,t.availability.partial,t.availability.stale,t.availability.sampled,t.details,t.latest,localDefinition(metric.id,lang) ?? metric.description]) {
      assert.ok(page.includes(text),text);
    }
    assert.deepEqual([...page.matchAll(/class="dt-index">(\d+)</g)].map(m => m[1]),['01','02','03','04']);
    assert.match(page, /<td>0<\/td>/);
    assert.match(page, /<td>28<\/td>/);
    assert.match(page, /75\s?%/);
    assert.match(page, /<svg [^>]+role="img"[^>]+Cloudflare HTTP · requests · 24 h/);
    assert.equal(page.match(/<circle [^>]+><title>/g).length,3);
    assert.match(page, /cx="202.00"/);
    assert.doesNotMatch(page, /extra=|private|<script|style=|period=90d|value="month"|NaN|undefined/);
    assert.match(page, /<summary>[^<]+<\/summary>\s*<div [^>]+tabindex="0">/);
    assert.match(page, /format=csv/);
    assert.match(page, /format=openmetrics/);
    assert.match(page, /openapi.json/);
    assert.ok(render(null,lang).includes(t.failure));
    assert.ok(render({...fixture,rows:[]},lang).includes(t.empty));
  }
});

test('dimension rows, provider messages and unavailable data cannot inject active content or fake readings', () => {
  const page = render({...fixture, availability:'unavailable',
    rows:[{...fixture.rows[0], dimensions:{country:'<img src=x>'},value:null,completeness:null}],
    incidents:[{property:'docs',title:'<script>',url:'javascript:alert(1)',start:now,status:'investigating'}],
  }, 'it','infrastructure');
  assert.match(page,/&lt;img src=x&gt;/);
  assert.match(page,/&lt;script&gt;/);
  assert.match(page,/Non disponibile/);
  assertNoElements(page, 'script', 'img');
  assert.doesNotMatch(page, /javascript:|<td>0<\/td>|role="img"/);
  assert.match(page,/<details open>/);
});

test('section routing keeps music on the original API and strips unrelated filters', () => {
  for (const key of ['music','bad','']) assert.equal(reportQuery(requestUrl(key)), null);
  for (const key of ['overview','network','web','github','infrastructure','transparency']) {
    assert.equal(reportQuery(requestUrl(key)), '/api/analytics/v1/' + (key === 'transparency' ? 'methodology' : key) + '?property=docs&metric=http_requests');
  }
  assert.match(render(fixture,'es','network'), /https:\/\/network.dottape.dev\/es\//);
  const methodology = render(fixture,'fr','transparency');
  assert.match(methodology, /Définitions des mesures/);
  assert.match(methodology, /\/fr\/privacy\//);
});

test('stats worker fetches public reports and passes validators without forwarding private headers', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async (url,options) => {
    if (url === 'https://api.dottape.dev/api/registry/v1/catalog') return new Response(null,{status:503});
    assert.equal(url, 'https://api.dottape.dev/api/analytics/v1/web?period=7d');
    const headers = new Headers(options.headers);
    assert.equal(headers.has('Cookie'),false);
    assert.equal(headers.has('Authorization'),false);
    if (headers.get('If-None-Match') === '"v1"') return new Response(null,{status:304,headers:{ETag:'"v1"'}});
    return Response.json(fixture);
  });
  const result = await worker.fetch(new Request(origin+'/?section=web&period=7d'),{
    ASSETS:{fetch:async () => new Response('<main>__PORTAL_CONTENT__</main>')},
  });
  assert.equal(result.status,200);
  const html = await result.text();
  assert.match(html, /Requests received at the edge/);
  assert.match(html, /data-state="unknown"/);
  assert.ok(html.indexOf('data-node-status') < html.indexOf('<h1>'));
  const response = await worker.fetch(new Request(origin+'/api/analytics/v1/web?period=7d',{
    headers:{Cookie:'private',Authorization:'private','If-None-Match':'"v1"'},
  }),{});
  assert.equal(response.status,304);
  assert.equal(response.headers.get('ETag'),'"v1"');
  assert.equal((await worker.fetch(new Request(origin+'/api/analytics/v1/admin'),{})).status,404);
  assert.equal(upstream.mock.callCount(),3);
});

test('every public metric has a localized title and definition', () => {
  for (const id of Object.keys(definitions)) {
    for (const lang of ['it','fr','es']) {
      assert.notEqual(metricName(id,lang),id);
      assert.ok(localDefinition(id,lang),id);
    }
  }
});

test('default Web compares zones, retains latest uniques, never mixes host totals or nonpublic paths into rankings', () => {
  const url = new URL(origin+'/?section=web');
  assert.match(reportQuery(url),/web\?period=7d$/);
  const rows = [
    ['zone-dottape','zone_unique_visitors',341],['zone-dottape','zone_unique_visitors',257],
    ['zone-dottape','zone_page_views',32],['zone-dottape','zone_page_views',100],
    ['docs','http_visits',50],['docs','http_visits',100],
    ['docs','http_top_pages',10,{page:'/it/'}],['docs','http_top_pages',90,{page:'/hidden/'}]
  ].map(([property,metric,value,dimensions={}],i)=>({...fixture.rows[i%2],dimensions,property,metric,value}));
  const snapshot = {...fixture, rows, properties:[...fixture.properties,{id:'zone-dottape',name:'dottape.dev (+ *.dottape.dev)'}],
    metrics:Object.entries(definitions).filter(([,m])=>m.category==='web').map(([id,m])=>({id,...m}))};
  const page=renderObservatory({lang:'en',url,snapshot});
  const summary=page.split('<details class="obs-full">')[0];
  assert.match(summary,/<strong>257<\/strong>/);
  assert.match(summary,/<strong>132<\/strong>/);
  assert.match(summary,/<b>150<\/b>/);
  assert.match(summary,/dottape.dev\/it\//);
  assert.doesNotMatch(summary,/598|hidden\//);
  assert.match(page,/<details class="obs-full">/);
});

test('Web compares every public host with visits, including the least visited site', async () => {
  const {properties} = await import('../apps/docs/observatory/properties.mjs');
  const hosts = properties.filter(p=>p.host).sort((a,b)=>Number(a.id==='community-site')-Number(b.id==='community-site'));
  const snapshot = {...fixture, properties:hosts, rows:hosts.map((p,i)=>({...fixture.rows[0],
    property:p.id,metric:'http_visits',value:hosts.length-i}))};
  const page = renderObservatory({lang:'en',url:new URL(origin+'/?section=web'),snapshot});
  const ranking = page.split('<ol class="dash-rank">')[1].split('</ol>')[0];
  assert.ok(ranking.includes('community.dottape.dev'));
  for (const host of hosts) assert.ok(ranking.includes(host.name),host.name);
});

test('unsupported filters return a localized way back, without retrying as an outage',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:400}));
  const assets = {fetch:async()=>new Response('__PORTAL_CONTENT__')};
  const page = await worker.fetch(new Request(origin+'/it/?section=ecosystem&source=accounts&property=catalog'),{ASSETS:assets});
  assert.equal(page.status,400);
  assert.equal(page.headers.has('Retry-After'),false);
  assert.match(await page.text(),/href="\?section=ecosystem">Ripristina filtri/);
});

test('suppressed daily sources surface successful synchronization without a numeric placeholder',()=>{
  for (const [lang,t] of Object.entries(copy)) for (const [section,source,id] of [
    ['ecosystem','accounts','accounts_registered'],['audience','browser','browser_visits']]) {
    const snapshot={...fixture,metrics:[{id,...definitions[id]}],rows:[],availability:'insufficient_data',
      health:[{property:source,source,availability:'insufficient_data',lastSuccess:now}],
      sources:[{id:source,name:source,interval:86400}],properties:[{id:source,name:source}]};
    const page=renderObservatory({lang,url:new URL(origin+'/?section='+section),snapshot});
    const visible=page.split('<details class="obs-sources">')[0];
    assert.ok(visible.includes(t.success));
    assert.ok(visible.includes(t.availability.insufficient_data));
    assert.doesNotMatch(visible,/<strong>0|NaN|undefined/);
  }
});

test('successful browser checks and publishable data are separate, grouped by report day',()=>{
  const properties=Array.from({length:7},(_,i)=>({id:'site'+i,name:'site'+i+'.example'}));
  const snapshot={...fixture,properties,rows:[],availability:'insufficient_data',
    sources:[{id:'browser',name:'Cloudflare Web Analytics',interval:86400}],
    metrics:[{id:'browser_visits',...definitions.browser_visits}],
    health:properties.map(({id},i)=>({property:id,source:'browser',checkStatus:'succeeded',
      availability:'insufficient_data',lastSuccess:now+i*hour,reportDay:'2026-12-14'}))};
  for (const [lang,t] of Object.entries(copy)) {
    const page=section=>renderObservatory({lang,url:new URL(origin+'/?section='+section),snapshot});
    const overview=page('overview').split('<table class="dash-health">')[1].split('</table>')[0];
    assert.ok(overview.includes(t.collection.succeeded+' 7/7'));
    assert.ok(overview.includes(t.availability.insufficient_data));
    assert.doesNotMatch(overview,/0\/7|dash-meter|undefined/);
    const audience=page('audience').split('<aside class="obs-coverage"')[1].split('</aside>')[0];
    assert.equal(audience.match(/2026-12-14 UTC/g)?.length,1);
    assert.ok(audience.includes(t.collection.browser));
    assert.equal(audience.match(/site\d\.example/g)?.length,7);
    const transparency=page('transparency');
    for (const label of [t.collection.check,t.collection.publicData,t.collection.day,'2026-12-14']) assert.ok(transparency.includes(label));
  }
});

test('pending listening checks show the first eligible instant without asserting suppression or success',()=>{
  for (const [lang,t] of Object.entries(copy)) {
    const snapshot={...fixture,rows:[],availability:'unavailable',
      sources:[{id:'events',name:'Workers Analytics Engine',interval:86400}],
      metrics:[{id:'tape_completed',...definitions.tape_completed}],
      health:[{property:'opt-in',source:'events',checkStatus:'pending',lastSuccess:null,
        availability:'unavailable',firstCheckAt:now}]};
    const page=renderObservatory({lang,url:new URL(origin+'/?section=listening'),snapshot});
    const notice=page.split('<aside class="obs-coverage"')[1].split('</aside>')[0];
    for (const label of [t.collection.pending,t.collection.first,'2026-12-15 12:00:00 UTC']) assert.ok(notice.includes(label));
    assert.ok(!notice.includes(t.collection.succeeded));
  }
});
