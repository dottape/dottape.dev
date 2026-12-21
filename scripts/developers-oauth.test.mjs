import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { createHash, randomBytes } from 'node:crypto';
import { communityDB } from './helpers/community-db.mjs';

// The provider imports this Workers base class even for its standalone authorization server.
// Run the actual provider, including token encryption, PKCE checks and storage, in Node.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'cloudflare:workers') {
      return { shortCircuit: true, url: 'data:text/javascript,export class WorkerEntrypoint {}' };
    }
    return next(specifier, context);
  },
});
const { createClient, oauthFetch, consent } = await import('../apps/developers/oauth.mjs');
const { default: worker, DevelopersAdmin } = await import('../apps/developers/worker.mjs');
hooks.deregister();

const origin = 'https://developers.dottape.dev';
const callback = 'https://reader.example.test/return';
const random = () => randomBytes(32).toString('base64url');

function kv() {
  const values = new Map();
  return {
    async get(key, options) {
      const row = values.get(key);
      if (!row) return null;
      return options?.type === 'json' ? JSON.parse(row.value) : row.value;
    },
    async put(key, value, options) { values.set(key, { value, metadata: options?.metadata }); },
    async delete(key) { values.delete(key); },
    async list({ prefix }) {
      const keys = [...values].filter(([name]) => name.startsWith(prefix)).map(([name, row]) => ({ name, metadata: row.metadata }));
      return { keys, list_complete: true };
    },
  };
}

async function setup(t, stage = 'sandbox') {
  const { db, DB } = communityDB(t);
  db.exec(readFileSync(new URL('../apps/developers/schema.sql', import.meta.url), 'utf8'));
  const session = { subject: random(), alias: 'A reader', grantId: random(), lang: 'it' };
  const env = { DB, SANDBOX_OAUTH_KV: kv(), PRODUCTION_OAUTH_KV: kv(), ISSUER: {
    developersActive: async proof => proof.subject === session.subject && proof.grantId === session.grantId,
  } };
  const register = async target => {
    const id = await createClient(env, target, 'Reader', callback);
    db.prepare("INSERT INTO apps (id,owner,name,stage) VALUES (?,?,'Reader',?)").run(id, session.subject, target);
    db.prepare('INSERT INTO clients (app_id,stage,client_id,callback,enabled) VALUES (?, ?, ?, ?, 1)')
      .run(id, target, id, callback);
    return id;
  };
  const id = await register(stage);
  const verifier = random(), state = random();
  const send = (path, init = {}, user = session) => oauthFetch(new Request(origin + path, init), env, {}, user);
  const authorize = (changes = {}, user = session) => send('/' + stage + '/oauth/authorize?' + new URLSearchParams({
    response_type: 'code', client_id: id, redirect_uri: callback, scope: 'profile', state,
    code_challenge_method: 'S256', code_challenge: createHash('sha256').update(verifier).digest('base64url'), ...changes,
  }), {}, user);
  const prompt = async (changes = {}) => {
    const response = await authorize(changes);
    assert.equal(response.status, 303);
    const target = new URL(response.headers.get('location'), origin);
    assert.equal(target.pathname, '/it/apps/');
    return target.searchParams.get('consent');
  };
  const code = async (changes = {}) => {
    const target = new URL(await consent(env, session, await prompt(changes), true));
    assert.equal(target.href.split('?')[0], callback);
    assert.equal(target.searchParams.get('state'), state);
    assert.equal(target.searchParams.get('iss'), origin + '/' + stage);
    return target.searchParams.get('code');
  };
  const post = (body, target = stage) => send('/' + target + '/oauth/token', {
    method: 'POST', body: new URLSearchParams(body), headers: { origin: 'https://reader.example.test' },
  }, null);
  const token = (value, changes = {}) => post({ grant_type: 'authorization_code', client_id: id,
    code: value, redirect_uri: callback, code_verifier: verifier, ...changes });
  const me = (value, target = stage) => send('/' + target + '/v1/me', { headers: { authorization: 'Bearer ' + value } }, null);
  return { env, session, id, db, send, authorize, prompt, code, post, token, me, register };
}

for (const stage of ['sandbox', 'production']) {
  test(stage + ' exposes only an app-specific subject and the permitted alias', async t => {
    const { env, session, id, token, code, me, post, register } = await setup(t, stage);
    const response = await token(await code());
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('access-control-allow-credentials'), null);
    const data = await response.json();
    assert.equal(data.scope, 'profile');
    assert.equal(data.expires_in, 3600);
    assert.equal(data.refresh_token, undefined);
    assert.ok(!data.access_token.includes(session.subject));
    const profile = await me(data.access_token);
    assert.equal(profile.status, 200);
    const body = await profile.json();
    assert.deepEqual(Object.keys(body).sort(), ['alias', 'subject']);
    assert.notEqual(body.subject, session.subject);
    assert.equal(body.alias === session.alias, stage === 'production');
    assert.equal((await me(data.access_token, stage === 'sandbox' ? 'production' : 'sandbox')).status, 401);
    const other = await register(stage);
    const second = await (await token(await code({ client_id: other }), { client_id: other })).json();
    assert.notEqual((await (await me(second.access_token)).json()).subject, body.subject);
    assert.equal((await post({ client_id: id, token: data.access_token })).status, 200);
    assert.equal((await me(data.access_token)).status, 401);
    env.ISSUER.developersActive = async () => false;
    assert.equal((await me(second.access_token)).status, 401);
  });
}

test('discovery and consent use the correct stage, exact callback, caller and one-time transaction', async t => {
  const { env, session, send, authorize, prompt, db } = await setup(t);
  const metadata = await (await send('/.well-known/oauth-authorization-server/sandbox')).json();
  assert.equal(metadata.issuer, origin + '/sandbox');
  assert.deepEqual(metadata.grant_types_supported, ['authorization_code']);
  assert.deepEqual(metadata.token_endpoint_auth_methods_supported, ['none']);
  assert.equal(metadata.registration_endpoint, undefined);
  assert.deepEqual(metadata.code_challenge_methods_supported, ['S256']);
  assert.deepEqual(metadata.scopes_supported, ['profile']);
  assert.deepEqual(metadata.response_types_supported, ['code']);
  assert.equal(await send('/sandbox/oauth/register'), null);
  assert.equal(await send('/apps/'), null);
  const login = await authorize({}, null);
  const url = new URL(login.headers.get('location'), origin);
  assert.equal(url.pathname, '/account/login');
  assert.match(url.searchParams.get('next'), /^\/sandbox\/oauth\/authorize\?/);
  const handle = await prompt();
  assert.equal(await consent(env, { ...session, subject: random() }, handle, true), null);
  const denied = new URL(await consent(env, session, handle, false));
  assert.equal(denied.searchParams.get('error'), 'access_denied');
  assert.equal(denied.searchParams.has('code'), false);
  assert.equal(await consent(env, session, handle, true), null);
  const expiring = await prompt();
  db.prepare('UPDATE consents SET expires = 0 WHERE id = ?').run(expiring);
  assert.equal(await consent(env, session, expiring, true), null);
  const once = await prompt();
  const two = await Promise.all([consent(env, session, once, true), consent(env, session, once, true)]);
  assert.equal(two.filter(Boolean).length, 1);
});

test('disabled clients cannot authorize, complete consent, exchange codes or read a profile', async t => {
  const { env, session, authorize, token, code, prompt, db, me } = await setup(t);
  const { access_token } = await (await token(await code())).json();
  const pending = await prompt();
  db.exec('UPDATE clients SET enabled = 0');
  assert.equal((await me(access_token)).status, 401);
  assert.equal((await authorize()).status, 400);
  assert.equal(await consent(env, session, pending, true), null);
  db.exec('UPDATE clients SET enabled = 1');
  const value = await code();
  db.exec('UPDATE clients SET enabled = 0');
  assert.equal((await token(value)).status, 400);
});

test('invalid callbacks, unsupported grants, weak PKCE, replay and scope escalation fail closed', async t => {
  const { env, id, authorize, code, token, post, send } = await setup(t);
  for (const uri of ['https://u:p@reader.example.org/cb', 'https://*.example.org/', 'http://example.org/cb',
    'https://reader.example.org/cb#fragment', 'http://localhost:9000/cb']) {
    await assert.rejects(createClient(env, 'production', 'Reader', uri));
  }
  assert.ok(await createClient(env, 'sandbox', 'Reader', 'http://localhost:9000/cb'));
  for (const changes of [{ redirect_uri: callback + '/x' }, { state: '' }, { scope: 'email' },
    { code_challenge_method: 'plain' }, { code_challenge: '' }, { response_type: 'token' }, { client_id: random() }]) {
    const res = await authorize(changes);
    assert.equal(res.status, 400);
    assert.equal(res.headers.has('location'), false);
  }
  assert.equal((await token(await code(), { code_verifier: random() })).status, 400);
  const once = await code();
  assert.equal((await token(once)).status, 200);
  assert.equal((await token(once)).status, 400);
  assert.equal((await post({ grant_type: 'refresh_token', client_id: id, refresh_token: random() })).status, 400);
  for (const path of ['/sandbox/oauth/token', '/sandbox/v1/me']) {
    const r = await send(path, { method: 'OPTIONS' });
    assert.equal(r.status, 204);
    assert.equal(r.headers.get('access-control-allow-origin'), '*');
    assert.equal(r.headers.has('access-control-allow-credentials'), false);
  }
});

test('Worker binds the account flow to this browser and gates live sandbox and production credentials', async t => {
  const { db, DB } = communityDB(t);
  db.exec(readFileSync(new URL('../apps/developers/schema.sql', import.meta.url), 'utf8'));
  const subject = random(), grantId = random();
  const limit = {limit: async () => ({success:true})};
  let active = true;
  const env = {
    DB, SANDBOX_OAUTH_KV: kv(), PRODUCTION_OAUTH_KV: kv(), REQUEST_LIMIT:limit, LOGIN_LIMIT:limit,
    ASSETS:{fetch:async () => Response.json({page:true})},
    ISSUER:{
      developersExchange:async input => {
        assert.equal(input.code,'opaque');
        assert.equal(createHash('sha256').update(input.verifier).digest('base64url'),query.get('code_challenge'));
        return {subject,alias:'Author',grantId,issuer:'https://auth.dottape.dev'};
      },
      developersActive:async input => active && input.subject === subject && input.grantId === grantId,
      developersOwned:async () => [{name:'Community',organization:'dottape'}],
    },
  };
  const ctx = {waitUntil(){}};
  const get = (path, headers = {}) => worker.fetch(new Request(origin + path,{headers}),env,ctx);
  const post = (action, body, source = origin) => worker.fetch(new Request(origin + '/manage/' + action, {
    method:'POST', headers:{Origin:source, Cookie:cookie, 'Content-Type':'application/json'}, body:JSON.stringify(body),
  }),env,ctx);
  assert.equal((await get('/')).status,200);
  assert.deepEqual(await (await get('/manage/session')).json(),{user:null});
  const login = await get('/account/login?lang=it&next=//other.example');
  const query = new URL(login.headers.get('Location')).searchParams;
  assert.equal(query.get('client_id'),'developers-web');
  assert.match(login.headers.get('Set-Cookie'),/HttpOnly; Secure; SameSite=Lax/);
  const headers = { Cookie:login.headers.get('Set-Cookie').split(';')[0] };
  const receipt = '/account/return?code=opaque&iss=https://auth.dottape.dev&state=' + query.get('state');
  assert.equal((await get(receipt)).status,400);
  assert.equal((await get(receipt + 'wrong',headers)).status,400);
  const returned = await get(receipt, headers);
  assert.equal(returned.headers.get('Location'),'/it/apps/');
  assert.equal((await get(receipt,headers)).status,400);
  const cookie = returned.headers.getSetCookie().find(v => v.startsWith('__Host-dt_session=')).split(';')[0];
  const info = await get('/manage/session',{Cookie:cookie});
  assert.match(info.headers.get('Cache-Control'),/no-store/);
  assert.equal((await info.json()).organizations[0].organization,'dottape');
  const input = {name:'Reader',callback};
  assert.equal((await post('create',input,'https://other.example')).status,403);
  const { key } = await (await post('create',input)).json();
  const api = (stage, key, path = 'app') => get('/' + stage + '/v1/' + path,{ Authorization:'Bearer ' + key });
  const result = await (await api('sandbox',key)).json();
  assert.equal(result.name,'Reader');
  assert.equal((await api('production',key)).status,401);
  assert.equal((await (await api('sandbox',key,'catalog')).json()).editions[0].title,'Sandbox demo');
  assert.equal((await post('request',{id:result.id,callback:'https://production.example/callback',purpose:'Read a profile'})).status,200);
  const admin = Object.create(DevelopersAdmin.prototype);
  admin.env = env;
  const {apps:[pending]} = await admin.inventory(1);
  assert.equal(pending.stage,'pending');
  assert.equal((await post('review',{})).status,404);
  assert.deepEqual(await admin.decide({id:result.id,revision:pending.revision,reviewer:random(),approve:true}),{ok:true});
  const {key:production} = await (await post('rotate',{id:result.id,stage:'production'})).json();
  assert.equal((await api('production',production)).status,200);
  assert.equal((await api('sandbox',production)).status,401);
  active = false;
  assert.equal((await post('create',input)).status,401);
  await post('logout',{});
  assert.equal(db.prepare('SELECT count(*) n FROM sessions').get().n,0);
});

test('sandbox membership is app-specific and re-adding a tester cannot revive old codes or tokens', async t => {
  const { env, session, id, db, authorize, prompt, code, token, me, register } = await setup(t);
  db.prepare('UPDATE apps SET owner=? WHERE id=?').run(random(),id);
  const denied = async () => {
    const response = await authorize();
    assert.equal(response.status,303);
    const target = new URL(response.headers.get('Location'));
    assert.equal(target.href.split('?')[0],callback);
    assert.equal(target.searchParams.get('error'),'access_denied');
    assert.equal(target.searchParams.has('code'),false);
  };
  await denied();
  const add = app => db.prepare('INSERT INTO sandbox_testers VALUES (?,?,?,?)').run(app,session.subject,'listener',random());
  add(await register('sandbox'));
  await denied();
  add(id);
  const handle = await prompt();
  const old = await code();
  const { access_token } = await (await token(await code())).json();
  assert.equal((await me(access_token)).status,200);
  db.prepare('DELETE FROM sandbox_testers WHERE app_id=?').run(id);
  assert.equal((await me(access_token)).status,401);
  await denied();
  add(id);
  assert.equal((await token(old)).status,400);
  assert.equal(await consent(env,session,handle,true),null);
  assert.equal((await me(access_token)).status,401);
  assert.equal((await token(await code())).status,200);
});
