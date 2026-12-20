import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { collectEventEstimates, collectPublicEvents } from '../apps/docs/observatory/analytics-engine.mjs';

const now=Date.parse('2026-12-20T14:00Z'),start=Date.parse('2026-12-18T00:00Z'),end=start+86400000;
const env={TELEMETRY_ENV:'production',TELEMETRY_PRODUCTION:{},TELEMETRY_READ_TOKEN:'fixture',
  OBS_CF_ACCOUNT_ID:'a'.repeat(32),TELEMETRY_READ_FROM:'2026-12-18',TELEMETRY_READ_DATASET:'fixture'};
const read=(fetch,changes={})=>collectEventEstimates({env:{...env,...changes},now,fetch});

test('one delayed UTC cut weights sampled events and suppresses small observed cells before export',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.function('toDateTime',value=>value);
  db.exec('CREATE TABLE fixture(timestamp,index1,blob1,blob2,blob3,blob4,double1,double2,_sample_interval)');
  const add=db.prepare("INSERT INTO fixture VALUES(?,'unstream','tape_completed','unstream',?,?,?,1,?)");
  for(let i=0;i<10;i++) {
    add.run(start/1000,'ios','app_store',1,i===0 ? 20 : 2);
    add.run(end/1000,'ios','app_store',1,20);
    add.run(start/1000-1,'ios','app_store',1,20);
    if (i<9) add.run(start/1000,'ios','testflight',1,99);
    add.run(start/1000,'android','open_testing',1,1);
    add.run(start/1000,'ipados','testflight',1,1);
    add.run(start/1000,'ios','app_store',2,1);
    if(i<9) add.run(start/1000,'android','play_store',1,99);
  }
  const fetch=async (url,options)=>{
    assert.equal(url,'https://api.cloudflare.com/client/v4/accounts/'+env.OBS_CF_ACCOUNT_ID+'/analytics_engine/sql');
    assert.equal(options.credentials,'omit');
    assert.equal(options.redirect,'error');
    const data=db.prepare(options.body.replace(/ FORMAT JSON$/,'')).all();
    return Response.json({rows:data.length,data});
  };
  const result=await read(fetch);
  assert.deepEqual(result,[{start,end,estimate:38,quality:'estimated',publication:'internal',product:'unstream',
    platform:'ios',distribution:'app_store',event:'tape_completed',schemaVersion:1,completionPolicyVersion:1}]);
  const publicRows=async()=> (await collectPublicEvents({env,now,fetch})).observations;
  assert.deepEqual(await publicRows(),[{metric:'tape_completed',start,end,value:30}]);
  add.run(start/1000,'ios','testflight',1,1);
  const rows=await read(fetch);
  assert.deepEqual(rows.sort((a,b)=>a.distribution.localeCompare(b.distribution)),
    [result[0],{...result[0],distribution:'testflight',estimate:892}]);
  assert.deepEqual(await publicRows(),[{metric:'tape_completed',start,end,value:930}]);
});

test('reader fails closed before approval and cannot select test or arbitrary datasets',async()=>{
  let calls=0;
  const fetch=()=>{calls++; throw new Error('Unexpected request')};
  for(const changes of [{TELEMETRY_READ_TOKEN:''},{TELEMETRY_ENV:'development'},{TELEMETRY_DEVELOPMENT:{}},
    {TELEMETRY_PRODUCTION:null},{TELEMETRY_READ_DATASET:'fixture UNION SELECT'},{TELEMETRY_READ_FROM:'2026-02-31'}]){
    await assert.rejects(read(fetch,changes),/Inactive/);
  }
  assert.deepEqual(await read(fetch,{TELEMETRY_READ_FROM:'2026-12-19'}),[]);
  assert.equal(calls,0);
});

test('UInt64 strings, duplicates, privacy minimum, invalid policy, unknown values and provider errors',async()=>{
  const entry={blob1:'tape_export_succeeded',blob2:'studio',blob3:'web',blob4:'web',double2:0,
    samples:'10',estimate:'29'};
  const deliver=(data,rows=data.length)=>read(async()=>Response.json({rows,data}));
  assert.equal((await deliver([entry]))[0].estimate,29);
  for(const change of [{samples:'9'},{estimate:'8'},{estimate:'9999999999999999'},{double2:1},
    {blob4:'testflight'},{blob1:'unknown'},{blob2:'unstream'}]) await assert.rejects(deliver([{...entry,...change}]));
  for (const blob1 of ['tape_import_succeeded','audio_playback_error']) {
    await assert.rejects(deliver([{...entry,blob1,blob2:'unstream',blob3:'ios',blob4:'testflight'}]));
  }
  await assert.rejects(deliver([entry,entry]));
  await assert.rejects(deliver([entry],2));
  await assert.rejects(read(async()=>new Response(null,{status:429})),/unavailable/);
});
