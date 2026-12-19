import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { communityDB } from './helpers/community-db.mjs';
import { referringDomain, increment, collectReferrals } from '../apps/docs/observatory/referrals.mjs';
import { day } from '../apps/docs/observatory/properties.mjs';
import { execute } from '../apps/docs/observatory/scheduler.mjs';
import { observatory } from '../apps/docs/observatory/api.mjs';

const response = new Response('',{headers:{'content-type':'text/html; charset=utf-8'}});
const req = (ref, extra={}, method='GET') => new Request('https://dottape.dev/it/?private=yes',{
  method,headers:{Referer:ref,'Sec-Fetch-Dest':'document',...extra},
});
test('referrals accept successful page navigations from known external domains only',()=>{
  const ref = 'https://www.google.it/private/path?q=hidden#person';
  assert.equal(referringDomain(req(ref),response),'google.it');
  for(const raw of ['https://dottape.dev/x','https://studio.dottape.dev/', 'http://127.0.0.1/', 'https://github.com.invalid/','null','']) {
    assert.equal(referringDomain(req(raw),response),null);
  }
  for(const headers of [{'Sec-Fetch-Dest':'iframe'},{'Sec-Fetch-Dest':'empty'},{'Sec-Purpose':'prefetch'}]) {
    assert.equal(referringDomain(req(ref,headers),response),null);
  }
  assert.equal(referringDomain(req(ref,{},'HEAD'),response),null);
  assert.equal(referringDomain(req(ref),new Response('')),null);
  assert.equal(referringDomain(req(ref),new Response(null,{status:404})),null);
});

test('one bounded count per allowed domain and closed day with no unpublished breakdown or total',async t=>{
  const {db,DB}=communityDB(t);
  for(const name of ['observatory','referrals','referrals'])db.exec(readFileSync('scripts/federation/'+name+'.sql','utf8'));
  const env = {REGISTRY:DB,OBS_LIMIT:{limit:async()=>({success:true})}};
  const start = Date.parse('2026-12-15T00:00:00Z');
  for(let i=0;i<10;i++) await increment(env,'github.com',start+i);
  await increment(env,'bing.com',start);
  await increment(env,'hidden.invalid',start);
  await increment({...env,OBS_LIMIT:{limit:()=>({success:false})}},'github.com',start);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM obs_referral_day').get().n,2);
  assert.deepEqual((await collectReferrals({env,now:start+100})).observations,[]);
  await execute(env,'referrals',{id:'docs'},start+day,collectReferrals);
  const api=await observatory(new Request('https://dottape.dev/api/analytics/v1/web?metric=web_referrals&period=7d'),env,null,start+day);
  const data=await api.json();
  assert.equal(data.rows.length,1);
  assert.deepEqual(data.rows[0].dimensions,{referrer:'github.com'});
  assert.equal(data.rows[0].value,10);
  assert.doesNotMatch(JSON.stringify(data),/bing.com|hidden.invalid/);
  await collectReferrals({env,now:start+2*day});
  assert.equal(db.prepare('SELECT COUNT(*) n FROM obs_referral_day').get().n,0);
});

test('GPC, DNT and sensitive destinations stop custom measurements, even with prior consent',async()=>{
  const {collect} = await import('../apps/docs/registry/counts.mjs');
  const {metaEvent} = await import('../apps/docs/meta-events.mjs');
  const {channel} = await import('../apps/docs/observatory/privacy.mjs');
  for (const header of ['DNT','Sec-GPC']) {
    assert.equal(referringDomain(req('https://github.com/x',{[header]:'1'}),response),null);
    const play = new Request('https://dottape.dev/api/analytics/play',{method:'POST',headers:{Origin:'https://unstream.app',[header]:'1'}});
    assert.equal((await collect(play,{})).status,403);
    const meta = new Request('https://dottape.dev/api/analytics/meta',{method:'POST',
      headers:{Origin:'https://dottape.dev','Sec-Fetch-Site':'same-origin',Cookie:'dottape.meta=v1-yes',[header]:'1'}});
    assert.equal((await metaEvent(meta,{})).status,403);
  }
  assert.equal(referringDomain(new Request('https://dottape.dev/sign-in/',{headers:req('https://github.com').headers}),response),null);
  assert.equal(channel(referringDomain(req('https://www.producthunt.com/private?q=x'),response)),'product-hunt');
  assert.equal(channel('google.com.fake'),'unknown');
  assert.equal(channel('chatgpt.com'),'ai-assistants');
});
