import test from 'node:test';
import assert from 'node:assert/strict';
import { observatory } from '../apps/docs/observatory/api.mjs';
import { renderObservatory, reportQuery } from '../apps/docs/portals/observatory.mjs';
import { copy } from '../apps/docs/portals/observatory-labels.mjs';
import portal from '../apps/docs/portals/worker.mjs';

const now = Date.parse('2026-12-15T12:05Z');
const data = {
  asOf:new Date(now).toISOString(),posts:24,comments:4,votes:10,downvotes:3,changelog:2,
  boards:{rfc:18,ideas:1,support:0,showcase:0,developers:0,unstream:2,dottape:3},
  statuses:{open:23,review:0,planned:1,progress:0,done:0,closed:0},
  rfc:{posts:18,comments:0,votes:8,downvotes:2},
};
const path = '/api/analytics/v1/community';
const request = (query='', origin='https://dottape.dev') => observatory(
  new Request(origin+path+query,{headers:{Cookie:'my-secret',Authorization:'my-secret'}}),{},null,now);
const url = new URL('https://stats.dottape.dev/?section=community&period=7d&property=docs');

test('only current public aggregate gauges enter the community reports and localized HTML',async t=>{
  const transport = t.mock.method(globalThis,'fetch',async(address,options)=>{
    assert.equal(address,'https://community.dottape.dev/api/dottape/analytics');
    assert.equal(options.credentials,'omit');
    assert.equal(options.redirect,'manual');
    assert.equal(options.headers,undefined);
    return Response.json({...data,email:'private@example.net',boards:{...data.boards,confidential:12}});
  });
  assert.equal(reportQuery(url),path);
  for (const q of ['?period=24h','?property=docs','?format=xml','?granularity=hour']) assert.equal((await request(q)).status,400);
  const local = await (await request('','http://localhost:8816')).json();
  assert.equal(local.availability,'unavailable');
  assert.equal(transport.mock.callCount(),0);
  const snapshot = await (await request()).json();
  assert.equal(snapshot.availability,'available');
  assert.equal(snapshot.rows.length,22);
  assert.equal(snapshot.rows.find(r=>r.metric==='community_rfc_comments').value,0);
  const csv = await (await request('?format=csv')).text();
  const metrics = await (await request('?format=openmetrics')).text();
  assert.match(csv,/community_boards_ideas/);
  assert.match(csv,/community_boards_unstream/);
  assert.match(csv,/community_boards_dottape/);
  assert.match(metrics,/dottape_obs_community_boards_dottape\{[^}]+\} 3\n/);
  assert.match(metrics,/dottape_obs_community_boards_unstream\{[^}]+\} 2\n/);
  assert.match(csv,/community_rfc_downvotes/);
  assert.match(metrics,/dottape_obs_community_statuses_planned\{[^}]+\} 1\n/);
  assert.doesNotMatch(JSON.stringify(snapshot)+csv+metrics,/private|confidential|my-secret/);
  for (const [lang,t] of Object.entries(copy)) {
    const html = renderObservatory({lang,url,snapshot});
    assert.ok(html.includes(t.community.labels[2]));
    assert.ok(html.includes(t.community.statuses[5]));
    assert.match(html,/<th scope="row">Unstream<\/th><td>2<\/td>/);
    assert.match(html,/<th scope="row">DotTape<\/th><td>3<\/td>/);
    assert.match(html,/<td>24<\/td><td>18<\/td>/);
    assert.match(html,/<td>3<\/td><td>2<\/td>/);
    assert.match(html,/<td>4<\/td><td>0<\/td>/);
    assert.match(html,/community\?format=csv/);
    assert.doesNotMatch(html,/undefined|NaN|<script|<select/);
  }
});

test('six-board snapshots retain Unstream and omit the DotTape gauge',async t=>{
  const boards = {...data.boards};
  delete boards.dottape;
  t.mock.method(globalThis,'fetch',async()=>Response.json({...data,posts:21,statuses:{...data.statuses,open:20},boards}));
  const snapshot = await (await request()).json();
  assert.equal(snapshot.availability,'available');
  assert.equal(snapshot.rows.length,21);
  assert.equal(snapshot.rows.find(r=>r.metric==='community_boards_unstream').value,2);
  assert.doesNotMatch(JSON.stringify(snapshot),/community_boards_dottape/);
  assert.match(renderObservatory({lang:'en',url,snapshot}),/<th scope="row">DotTape<\/th><td>—<\/td>/);
});

test('five-board snapshots never infer missing counts from other boards',async t=>{
  const boards = {...data.boards,unknown:8};
  delete boards.unstream;
  delete boards.dottape;
  t.mock.method(globalThis,'fetch',async()=>Response.json({...data,posts:19,statuses:{...data.statuses,open:18},boards}));
  const snapshot = await (await request()).json();
  assert.equal(snapshot.availability,'available');
  assert.equal(snapshot.rows.length,20);
  assert.doesNotMatch(JSON.stringify(snapshot),/unknown|community_boards_unstream|community_boards_dottape/);
  assert.match(renderObservatory({lang:'en',url,snapshot}),/<th scope="row">Unstream<\/th><td>—<\/td>/);
});

test('outages, stale results and invalid counts never become zeros or disclose errors',async t=>{
  const transport = t.mock.method(globalThis,'fetch',async()=>{throw new Error('confidential');});
  for (const bad of [null,{votes:-1},{comments:'4'},{rfc:{...data.rfc,votes:11}},{posts:20},
    {asOf:'2025-01-01T12:00Z'},{asOf:'tomorrow'},{boards:{}},{statuses:{}},
    {boards:{...data.boards,unstream:null}},{boards:{...data.boards,unstream:-1}},
    {boards:{...data.boards,unstream:undefined,unknown:2}},
    {boards:{...data.boards,dottape:null}},{boards:{...data.boards,dottape:-1}},
    {boards:{...data.boards,dottape:undefined,unknown:3}},
    {boards:{...data.boards,developers:undefined}}]) {
    if (bad) transport.mock.mockImplementation(async()=>Response.json({...data,...bad}));
    const snapshot = await (await request()).json();
    assert.equal(snapshot.availability,'unavailable');
    assert.deepEqual(snapshot.rows,[]);
    const page = renderObservatory({lang:'it',url,snapshot});
    assert.ok(page.includes(copy.it.failure));
    assert.doesNotMatch(page,/confidential|<td>0<\/td>/);
  }
});

test('the production Worker reads through the dedicated binding without forwarding user credentials', async t=>{
  const publicFetch = t.mock.method(globalThis,'fetch',async()=>{ throw Error('unexpected network fetch'); });
  const env = {COMMUNITY_STATS:{ async fetch(address,options) {
    assert.equal(this,env.COMMUNITY_STATS);
    assert.equal(address,'https://community.dottape.dev/api/dottape/analytics');
    assert.equal(options.headers,undefined);
    return Response.json(data);
  }}};
  const response = await observatory(new Request('https://dottape.dev'+path,{headers:{Cookie:'private'}}),env,null,now);
  assert.equal((await response.json()).availability,'available');
  assert.equal(publicFetch.mock.callCount(),0);
});

test('stats proxy forwards only the conditional public request',async t=>{
  t.mock.method(globalThis,'fetch',async(address,{headers})=>{
    assert.equal(address,'https://api.dottape.dev'+path);
    assert.deepEqual([...headers],[['if-none-match','"test"']]);
    return new Response(null,{status:304});
  });
  const result = await portal.fetch(new Request(url.origin+path,{headers:{Cookie:'private','If-None-Match':'"test"'}}),{});
  assert.equal(result.status,304);
});

test('community membership and reply groups are optional, dated and disclosure limited',async t=>{
  let membership = {checkedAt:now-10000, minimum:30, email:'private@example.invalid'};
  let withReplies=10;
  t.mock.method(globalThis,'fetch',async()=>Response.json({...data,membership,withReplies}));
  const report=await (await request()).json();
  const members=report.rows.find(r=>r.metric==='community_members');
  assert.equal(members.value,30);
  assert.equal(members.collectedAt,now-10000);
  assert.equal(members.quality,'estimated');
  assert.equal(report.rows.find(r=>r.metric==='community_unanswered').value,14);
  assert.doesNotMatch(JSON.stringify(report),/private@example/);
  for(const entry of [{checkedAt:now,minimum:32},{checkedAt:now+3600000,minimum:10},{checkedAt:0,minimum:30},{checkedAt:now}]) {
    membership=entry;withReplies=22;
    const result=await (await request()).json();
    assert.equal(result.rows.length,22);
    assert.doesNotMatch(await (await request('?format=csv')).text(),/community_members|community_unanswered/);
    assert.doesNotMatch(await (await request('?format=openmetrics')).text(),/community_members|community_unanswered/);
  }
});
