import test from 'node:test';
import assert from 'node:assert/strict';
import { telemetry } from '../apps/docs/observatory/telemetry.mjs';
import { category, sendTelemetry } from '../analytics/telemetry.mjs';
import schema from '../analytics/telemetry-v1.json' with { type:'json' };

const endpoint = '/api/analytics/events/v1';
const origin = 'https://dottape.dev';
const local = 'http://localhost:8816';
const native = {schemaVersion:1,product:'unstream',event:'tape_completed',platform:'ios',distribution:'app_store',completionPolicyVersion:1};
const web = {schemaVersion:1,product:'dottape',platform:'web',distribution:'web',event:'tape_validation_succeeded'};
function harness() {
  const writes = [], keys = [];
  const env = {
    TELEMETRY_ENV:'production',
    TELEMETRY_LIMIT:{limit:async ({key}) => ({success:Boolean(keys.push(key))})},
    TELEMETRY_PRODUCTION:{writeDataPoint:point => writes.push(point)},
  };
  const submit = (body=native, headers={}, url=origin+endpoint) => telemetry(new Request(url,{
    method:'POST', headers:{'Content-Type':'application/json',...headers},
    body:typeof body === 'string' || body instanceof Uint8Array ? body : JSON.stringify(body),
  }),env);
  return {env,submit,writes,keys};
}

test('the event list is unambiguous and each key has a compatible channel', () => {
  const seen = new Set();
  for (const branch of schema.oneOf) for (const product of branch.properties.product.enum) {
    for (const event of branch.properties.event.enum) {
      assert(!seen.has(product+event));
      seen.add(product+event);
      const channel = schema.anyOf.find(b => b.properties.product.enum.includes(product)).properties;
      const data = {schemaVersion:1,product,event,platform:channel.platform.enum[0],
        distribution:channel.distribution.enum[0],...(branch.required && {completionPolicyVersion:1})};
      assert.equal(category(data),branch.title);
      for (const field of schema.required) assert.equal(category({...data,[field]:null}),null);
    }
  }
});

test('native, browser and embedded signals write fixed fields only', async () => {
  const {submit,writes,keys} = harness();
  const response = await submit(native,{'User-Agent':'private','CF-Connecting-IP':'192.0.2.1'});
  assert.equal(response.status,204);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'),null);
  assert.deepEqual(keys,['admission','unstream/tape_completed']);
  assert.deepEqual(writes,[{indexes:['unstream'],blobs:['tape_completed','unstream','ios','app_store'],doubles:[1,1]}]);
  assert.equal((await submit(web,{origin})).status,204);
  assert.deepEqual(writes[1].doubles,[1,0]);
  assert.equal((await submit({...native,product:'embedded_player',platform:'embedded',distribution:'direct'})).status,204);
});

test('closed vocabulary rejects metadata, private content, replay IDs and wrong policy', async () => {
  const {submit,writes} = harness();
  for (const key of ['accountId','deviceId','userId','email','privateTapeHash','installationId','timestamp',
    'properties','token','filename','session','eventId','metadata','__proto__','constructor']) {
    assert.equal((await submit({...native,[key]:'private'})).status,400);
  }
  for (const data of [{...native,platform:'android'},{...native,event:'playback_paused'},
    {...native,completionPolicyVersion:2},{...native,completionPolicyVersion:undefined},
    {...web,completionPolicyVersion:1},{...web,product:'studio'},[native],'null','{}','{',
    JSON.stringify(native).replace('{','{"event":"private",'),new Uint8Array([0xff])]) {
    assert.equal((await submit(data)).status,400);
  }
  assert.equal((await submit(' '.repeat(513))).status,413);
  assert.equal((await submit(native,{'Content-Length':'9999'})).status,413);
  assert.equal((await submit(native,{'Content-Type':'text/plain'})).status,415);
  assert.equal((await submit(native,{'Content-Encoding':'gzip'})).status,415);
  assert.deepEqual(writes,[]);
});

test('reject credentials, referrers, URL parameters, browser/native and environment mixing', async () => {
  const {submit,writes,env} = harness();
  for (const key of ['Cookie','Authorization','Proxy-Authorization','Referer','Sec-GPC','DNT']) {
    assert.equal((await submit(web,{origin,[key]:'1'})).status,403);
  }
  assert.equal((await submit(web)).status,403);
  assert.equal((await submit(web,{origin:'https://other.invalid'})).status,403);
  assert.equal((await submit(web,{origin,'Sec-Fetch-Site':'cross-site'})).status,403);
  assert.equal((await submit({...web,product:'unstream',event:'tape_import_succeeded'},{origin})).status,403);
  assert.equal((await submit(native,{origin})).status,403);
  assert.equal((await telemetry(new Request(origin+endpoint,{method:'OPTIONS'}),env)).status,405);
  const beta = {...native,distribution:'testflight'};
  assert.equal((await submit(beta,{origin})).status,403);
  for (const url of [origin+endpoint+'?x=1',local+endpoint,'https://preview.invalid'+endpoint]) {
    assert.equal((await submit(native,{},url)).status,404);
  }
  env.TELEMETRY_DEVELOPMENT = env.TELEMETRY_PRODUCTION;
  assert.equal((await submit(native)).status,404);
  delete env.TELEMETRY_PRODUCTION;
  env.TELEMETRY_ENV = 'development';
  assert.equal((await submit(beta)).status,404);
  assert.equal((await submit(native,{},local+endpoint)).status,403);
  assert.deepEqual(writes,[]);
  assert.equal((await submit(beta,{},local+endpoint)).status,204);
});

test('only iPhone TestFlight listening can enter production, always under its own channel', async () => {
  const {submit,writes} = harness();
  const beta = {...native,distribution:'testflight'};
  const {completionPolicyVersion, ...other} = beta;
  for (const body of [{...beta,platform:'ipados'},{...other,event:'tape_import_succeeded'},
    {...other,event:'audio_playback_error'},{...other,event:'tape_import_failed'},
    ...['internal_testing','closed_testing','open_testing'].map(distribution=>({...native,platform:'android',distribution}))]) {
    assert.equal((await submit(body)).status,403);
  }
  for (const body of [{...beta,platform:'simulator'},{...beta,distribution:'sandbox'},{...beta,receipt:'secret'}]) {
    assert.equal((await submit(body)).status,400);
  }
  for (const key of ['Cookie','Authorization','Referer','DNT','Sec-GPC']) {
    assert.equal((await submit(beta,{[key]:'1'})).status,403);
  }
  assert.equal((await submit(beta,{},'https://unstream.app'+endpoint)).status,403);
  assert.deepEqual(writes,[]);
  for (const event of ['playback_started','tape_completed','jcard_opened']) {
    assert.equal((await submit({...beta,event})).status,204);
    assert.deepEqual(writes.at(-1),{indexes:['unstream'],blobs:[event,'unstream','ios','testflight'],doubles:[1,1]});
  }
});

test('missing configuration, exhausted budgets and failures never return an admitted event', async () => {
  for (const key of ['TELEMETRY_ENV','TELEMETRY_LIMIT','TELEMETRY_PRODUCTION']) {
    const {submit,env,writes} = harness();
    delete env[key];
    assert.equal((await submit()).status,404);
    assert.deepEqual(writes,[]);
  }
  const {submit,env,writes} = harness();
  for (const denied of ['admission','unstream/tape_completed']) {
    env.TELEMETRY_LIMIT.limit = async ({key}) => ({success:key!==denied});
    assert.equal((await submit()).status,429);
  }
  env.TELEMETRY_LIMIT.limit = async () => { throw Error(); };
  assert.equal((await submit()).status,503);
  assert.deepEqual(writes,[]);
});

test('web sender drops offline, disabled, unknown and privacy-protected signals without retries', async () => {
  const sent = [];
  const browser = {location:{origin:'https://unstream.app'},navigator:{},fetch:async (...args) => {sent.push(args); throw Error();}};
  for (const n of [{onLine:false},{globalPrivacyControl:true},{doNotTrack:'1'},{msDoNotTrack:'yes'}]) {
    await sendTelemetry('tape_completed',{listening:true},{...browser,navigator:n});
  }
  await sendTelemetry('tape_completed',{product:true},browser);
  await sendTelemetry('audio_playback_error',{listening:true},browser);
  await sendTelemetry('jcard_opened',{},browser);
  await sendTelemetry('secret',{listening:true},browser);
  await sendTelemetry('tape_completed',{listening:true},{...browser,location:{origin:'https://preview.invalid'}});
  assert.equal(sent.length,0);
  await sendTelemetry('tape_completed',{listening:true,accountId:'private'},browser);
  assert.equal(sent.length,1);
  const [[url,options]] = sent;
  assert.equal(url,browser.location.origin+endpoint);
  assert.equal(options.credentials,'omit');
  assert.equal(options.referrerPolicy,'no-referrer');
  assert.equal(options.redirect,'error');
  assert.deepEqual(JSON.parse(options.body),{...native,platform:'web',distribution:'web'});
});

test('Studio serves static assets and accepts only its own opted-in web contract',async()=>{
  const {default:studio}=await import('../apps/studio/worker.mjs');
  const {env,writes}=harness();
  env.ASSETS={fetch:()=>new Response('asset')};
  const origin='https://studio.dottape.dev';
  const event={...web,product:'studio',event:'tape_export_succeeded'};
  const send=(data,headers={})=>studio.fetch(new Request(origin+endpoint,{method:'POST',
    headers:{origin,'Content-Type':'application/json',...headers},body:JSON.stringify(data)}),env);
  assert.equal(await (await studio.fetch(new Request(origin+'/it/'),env)).text(),'asset');
  assert.equal((await send(event)).status,204);
  assert.equal((await send(native)).status,403);
  assert.equal((await send(web)).status,403);
  assert.equal((await send(event,{cookie:'secret'})).status,403);
  assert.equal((await send({...event,title:'secret'})).status,400);
  assert.equal(writes.length,1);
});
