import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import edge from '../apps/api/public.mjs';
import { api } from '../apps/api/index.mjs';
import { communityDB } from './helpers/community-db.mjs';

const site = 'https://dottape.dev';
const base = site + '/api/site/';
const headers = { origin: site, 'sec-fetch-site': 'same-origin', 'content-type': 'application/json' };

test('only the cookie-bound site namespace is routed to the API Worker on the site', () => {
  const config = JSON.parse(readFileSync('apps/api/wrangler.jsonc'));
  assert.deepEqual(config.routes.filter(r => !r.custom_domain), [{pattern: 'dottape.dev/api/site/*', zone_name: 'dottape.dev'}]);
  assert.ok(config.routes.some(r => r.custom_domain && r.pattern === 'api.dottape.dev'));
});

test('the site gateway preserves the request origin, cookies and payload on fixed routes only', async () => {
  const paths = {
    code: 'community/code?rfc=0006', verify: 'community/verify?rfc=0006', logout: 'community/logout?rfc=0006',
    github: 'community/github?rfc=0006', username: 'community/username', 'username/profile': 'community/username/profile',
    applications: 'registry/v1/applications', meta: 'analytics/meta',
  };
  for (const [path, target] of Object.entries(paths)) {
    const req = new Request(base + path, { method: 'POST', headers: { ...headers, cookie: 'host=value' }, body: '{}' });
    const res = await edge.fetch(req, { BACKEND: { async fetch(r) {
      assert.equal(r.url, site + '/api/' + target);
      assert.equal(r.headers.get('cookie'), 'host=value');
      assert.equal(r.headers.get('origin'), site);
      assert.equal(await r.text(), '{}');
      return new Response(null, {status: 204});
    } } });
    assert.equal(res.status, 204, path);
  }
  const get = new Request(base + 'applications?page=2', { headers: { 'sec-fetch-site':'same-origin' } });
  assert.equal(await (await edge.fetch(get, {BACKEND:{fetch:r=>new Response(r.url)}})).text(),site+'/api/registry/v1/applications?page=2');
});

test('site routing denies other origins, verbs, encoded aliases, and arbitrary upstreams', async () => {
  const blocked = { BACKEND:{fetch:()=>assert.fail('unexpected backend call')} };
  for (const url of ['https://api.dottape.dev/api/site/code', 'https://stats.dottape.dev/api/site/code',
    ...['%63ode','username/','identity','oauth/token','code?rfc=0001','applications?page=2','meta?x=1',
      'auth/callback/github','passkey/list','__proto__','https://other.invalid'].map(p=>base+p)]) {
    const res = await edge.fetch(new Request(url,{method:'POST',headers,body:'{}'}),blocked);
    assert.ok(res.status >= 400 && res.status < 500, url);
  }
  for(const extra of [{origin:'https://auth.dottape.dev'}, {origin:'null'}, {'sec-fetch-site':'cross-site'},
    {'sec-fetch-site':'same-site'}, {authorization:'Bearer x'}]) {
    const res=await edge.fetch(new Request(base+'code',{method:'POST',headers:{...headers,...extra}}),blocked);
    assert.equal(res.status,403);
    assert.equal(res.headers.has('access-control-allow-origin'),false);
  }
  for(const method of ['GET','PUT','OPTIONS']) {
    const res=await edge.fetch(new Request(base+'code',{method,headers}),blocked);
    assert.ok(res.status >= 400 && res.status < 500);
  }
  for(const h of [{},{origin:'https://other.invalid'},{'sec-fetch-site':'same-site'}]) {
    assert.equal((await edge.fetch(new Request(base+'username',{headers:h}),blocked)).status,403);
  }
});

test('a session stays on the host across verification, username and logout', async t => {
  const {db,DB}=communityDB(t);
  db.exec(readFileSync('apps/docs/community/usernames.sql','utf8'));
  let code;
  const env = { DB, COMMUNITY_BOARD:'openheard', COMMUNITY_PILOT_RFC:'0006', BETTER_AUTH_SECRET:crypto.randomUUID(),
    LOGIN_MAIL:{async sendLoginCode(_,pin){code=pin;return true;}} };
  const cookie = new Map();
  async function send(path, data) {
    const req = new Request(base + path,{method:data?'POST':'GET',headers:{...headers,'cf-connecting-ip':'192.0.2.1',
      cookie:[...cookie].map(([k,v])=>k+'='+v).join('; ')},body:JSON.stringify(data)});
    const r=await edge.fetch(req,{BACKEND:{fetch:r=>api.fetch(r,env,{})}});
    assert.equal(r.status,200,path);
    for(const c of r.headers.getSetCookie()){
      assert.doesNotMatch(c,/;\s*Domain=/i);
      const [k,v]=c.split(';')[0].split('=');
      cookie.set(k,v);
    }
    return r.json();
  }
  const email='alice@example.test';
  await send('code',{email});
  await send('verify',{email,code,alias:'Alice'});
  assert.equal((await send('username')).signedIn,true);
  await send('logout',{});
  assert.equal((await send('username')).signedIn,false);
});

test('browser forms and consent reporting use only the private site entry point', () => {
  for (const [file, path] of [['claim-identity.ts',''],['node-applications.ts','applications'],['AdPreferences.astro','meta']]) {
    const source = readFileSync('apps/docs/src/components/' + file, 'utf8');
    assert.ok(source.includes('/api/site/' + path), file);
    assert.doesNotMatch(source, /\/api\/(?:community|registry|analytics)\//);
  }
});

test('public privacy notices name the current event endpoint in every language', () => {
  const endpoint = 'https://api.dottape.dev/api/analytics/events/v1';
  for (const dir of ['docs','translations/it','translations/fr','translations/es']) {
    const notice = readFileSync(dir+'/privacy.md','utf8');
    const urls = [...notice.matchAll(/`(https?:\/\/[^\s`]+\/api\/analytics\/events\/[^\s`]+)`/g)];
    assert.deepEqual(urls.map(match => match[1]), [endpoint, endpoint], dir);
  }
});
