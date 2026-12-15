import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { communityDB } from './helpers/community-db.mjs';
import { expireApplications } from '../apps/docs/registry/applications.mjs';
import worker from '../apps/docs/worker.mjs';

const origin = 'https://dottape.dev';
const endpoint = '/api/registry/v1/applications';
const apply = { action:'apply', origin:'https://tapes.studio-music.dev', name:'Studio Music', consent:true };
const operation = (action,{id,revision}) => ({action,id,revision});
const pricing = {model:'free',revision:2};
const passed = () => Response.json({ok:true,pricing});
const day = 86400000;

function fixture(t) {
  const { DB } = communityDB(t);
  const { DB:REGISTRY, db } = communityDB(t);
  for (const migration of ['catalog','managed','applications']) {
    db.exec(readFileSync(new URL('./federation/'+migration+'.sql',import.meta.url),'utf8'));
  }
  let code;
  const calls = [];
  const env = {
    DB, REGISTRY, BETTER_AUTH_SECRET:crypto.randomUUID(), MODERATOR_EMAIL:'moderator@example.test',
    MAIL_FROM:'login@example.test', MAILER:{send(message) { code = message.text.match(/\d{6}/)[0]; }},
    COMMUNITY_PILOT_RFC:'0006', NODE_INTAKE:'on', NODE_LIMIT:{limit:()=>({success:true})},
    NODE_VERIFIER:{fetch(url,options) { calls.push({url,body:JSON.parse(options.body)}); return passed(); }},
  };
  t.mock.method(globalThis,'fetch',()=>assert.fail('No external network in admission tests'));
  async function browser(alias) {
    const jar = new Map();
    async function send(path, data, headers={}) {
      const response = await worker.fetch(new Request(origin+path,{
        method:data ? 'POST' : 'GET',body:JSON.stringify(data),
        headers:{origin,'Content-Type':'application/json','cf-connecting-ip':'192.0.2.1',
          cookie:[...jar].map(([key,v])=>key+'='+v).join('; '),...headers},
      }),env);
      for (const value of response.headers.getSetCookie()) {
        const [key,v] = value.split(';')[0].split('=');
        jar.set(key,v);
      }
      return response;
    }
    if (alias) {
      const email = alias+'@example.test';
      assert.equal((await send('/api/community/code',{email})).status,200);
      assert.equal((await send('/api/community/verify',{email,alias,code})).status,200);
    }
    const request = async (data, status=200, headers) => {
      const response = await send(endpoint,data,headers);
      assert.equal(response.status,status,data?.action ?? 'list');
      assert.equal(response.headers.get('Cache-Control'),'private, no-store');
      assert.match(response.headers.get('X-Robots-Tag'),/noindex/);
      return response.json();
    };
    return {request,send, mine:async()=> (await request()).applications[0]};
  }
  return {env,db,calls,browser};
}

test('node intake requires verified ownership of an account, same-origin consent and an enabled verifier', async t=>{
  const {browser,env,db} = fixture(t);
  const guest = await browser();
  assert.equal((await guest.request()).user,null);
  await guest.request(apply,401);
  const {request} = await browser('operator');
  await request(apply,403,{origin:'https://other.invalid'});
  await request(undefined,403,{'Sec-Fetch-Site':'cross-site'});
  await request({...apply,consent:false},400);
  await request({...apply,origin:'https://tapes.dottape.dev'},400);
  await request(apply,415,{'Content-Type':'text/plain'});
  env.NODE_LIMIT.limit=()=>({success:false});
  await request(apply,429);
  env.NODE_INTAKE='off';
  await request(apply,503);
  assert.equal(db.prepare('SELECT count(*) n FROM node_applications').get().n,0);
});

test('one claim reaches the verifier, only reviewers see contact, approval grants no replicas and revocation removes enrollment', async t=>{
  const {browser,db,calls} = fixture(t);
  const owner=await browser('artist'), peer=await browser('another'), reviewer=await browser('moderator');
  const {id,challenge}=await owner.request(apply);
  assert.match(challenge,/^[a-f0-9]{64}$/);
  assert.deepEqual(await owner.request({...apply,origin:apply.origin+':443/'}),{ok:true,id});
  await peer.request(apply,409);
  const first=await owner.mine();
  assert.equal(first.status,'pending');
  assert.equal((await reviewer.request()).queue.length,0);
  assert.ok(!JSON.stringify(first).includes(challenge));
  const verify=operation('verify',first);
  await peer.request(verify,409);
  await peer.request(operation('withdraw',first),409);
  const responses=await Promise.all([owner.send(endpoint,verify),owner.send(endpoint,verify)]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
  const challengeHash=createHash('sha256').update(challenge).digest('hex');
  assert.deepEqual(calls,[{url:'https://admission.internal/check',body:{origin:apply.origin,challengeHash}}]);
  const reviewed=await owner.mine();
  assert.equal(reviewed.status,'review');
  assert.equal(reviewed.challengeUntil,null);
  assert.equal(db.prepare('SELECT challenge_hash FROM node_applications').get().challenge_hash,null);
  await owner.request(operation('verify',reviewed),409);
  assert.equal(calls.length,1);
  assert.equal(reviewed.contact,undefined);
  const other=await peer.request();
  assert.deepEqual([other.applications,other.queue],[[],[]]);
  const [record]=(await reviewer.request()).queue;
  assert.equal(record.contact,'artist@example.test');
  assert.deepEqual(record.pricing,pricing);
  assert.equal(record.account,undefined);
  await owner.request(operation('approve',reviewed),403);
  await reviewer.request(operation('approve',first),409);
  await reviewer.request(operation('approve',record));
  await reviewer.request(operation('reject',record),409);
  const enrolled=await owner.mine();
  assert.equal(enrolled.status,'approved');
  assert.equal(db.prepare('SELECT origin FROM services').get().origin,apply.origin);
  assert.equal(db.prepare('SELECT count(*) n FROM replicas').get().n,0);
  const publicView=await owner.send('/api/registry/v1/catalog');
  assert.equal(publicView.status,200);
  assert.doesNotMatch(await publicView.text(),/studio-music|Studio Music|example.test/);
  await reviewer.request(operation('revoke',enrolled));
  assert.equal((await owner.mine()).status,'revoked');
  assert.equal(db.prepare('SELECT count(*) n FROM services').get().n,0);
});

test('reviewers cannot approve themselves, rejected claims release the origin and withdrawal wins against a late probe',async t=>{
  const {env,browser,db}=fixture(t);
  const owner=await browser('artist'), reviewer=await browser('moderator');
  await reviewer.request(apply);
  await reviewer.request(operation('verify',await reviewer.mine()));
  await reviewer.request(operation('approve',await reviewer.mine()),409);
  await reviewer.request(operation('withdraw',await reviewer.mine()));
  await owner.request(apply);
  await owner.request(operation('verify',await owner.mine()));
  await reviewer.request(operation('reject',await owner.mine()));
  assert.equal((await owner.mine()).status,'rejected');
  await owner.request(apply);
  const started=Promise.withResolvers(), delayed=Promise.withResolvers();
  env.NODE_VERIFIER.fetch=()=>{started.resolve();return delayed.promise;};
  const result=owner.request(operation('verify',await owner.mine()),409);
  await started.promise;
  await owner.request(operation('withdraw',await owner.mine()));
  delayed.resolve(passed());
  await result;
  assert.equal((await owner.mine()).status,'withdrawn');
  assert.equal(db.prepare('SELECT count(*) n FROM services').get().n,0);
});

test('failed proof is consumed, reissue rotates it and expired claims are purged after retention',async t=>{
  const {env,browser,db}=fixture(t);
  const owner=await browser('artist');
  const {challenge}=await owner.request(apply);
  env.NODE_VERIFIER.fetch=async()=>Response.json({ok:false,reason:'raw upstream message'});
  await owner.request(operation('verify',await owner.mine()));
  const failed=await owner.mine();
  assert.equal(failed.reason,'unavailable');
  assert.equal(failed.challengeUntil,null);
  await owner.request(operation('verify',failed),409);
  await owner.request(operation('challenge',failed),409);
  db.exec('UPDATE node_applications SET issued=issued-61000');
  const rotated=await owner.request(operation('challenge',failed));
  assert.notEqual(rotated.challenge,challenge);
  const current=await owner.mine();
  await expireApplications(env,current.expires);
  await owner.request(operation('verify',current),409);
  assert.equal((await owner.mine()).status,'expired');
  await expireApplications(env,current.expires+30*day);
  assert.equal(await owner.mine(),undefined);
});

test('closed intake still permits withdrawal, revocation and scheduled expiry',async t=>{
  const {env,browser,db}=fixture(t);
  const owner=await browser('artist'), reviewer=await browser('moderator');
  await owner.request(apply);
  await owner.request(operation('verify',await owner.mine()));
  await reviewer.request(operation('approve',await owner.mine()));
  env.NODE_INTAKE='paused';
  delete env.NODE_VERIFIER;
  await owner.request(apply,503);
  await reviewer.request(operation('revoke',await owner.mine()));
  assert.equal(db.prepare('SELECT count(*) n FROM services').get().n,0);
  await expireApplications(env,Date.now()+31*day);
  assert.equal(await owner.mine(),undefined);
});

test('older private reviews remain reachable on a separate authenticated page', async t=>{
  const {browser,db}=fixture(t);
  const reviewer=await browser('moderator');
  const now=Date.now();
  for (let n=0;n<41;n++) db.prepare(`INSERT INTO node_applications
    (id,account,name,origin,status,issued,created,expires) VALUES(?,?,?,?,'review',?,?,?)`)
    .run(crypto.randomUUID(),'owner','Trial','https://node'+n+'.music-lab.dev',now,now,now+day+n);
  const first=await reviewer.request();
  assert.equal(first.queue.length,40);
  assert.equal(first.more,true);
  const last=await (await reviewer.send(endpoint+'?page=1')).json();
  assert.equal(last.queue.length,1);
  assert.equal(last.more,false);
  assert.equal(last.queue[0].origin,'https://node40.music-lab.dev');
});
