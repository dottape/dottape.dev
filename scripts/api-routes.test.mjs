import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { communityDB } from './helpers/community-db.mjs';
import { demos, nodes } from '../apps/docs/registry/pins.mjs';
import { api as app } from '../apps/api/index.mjs';

const api = 'https://api.dottape.dev';
const site = 'https://dottape.dev';
const send = (origin, path, init, env = {}) => app.fetch(new Request(origin + '/api/' + path, init), env, {});

for (const origin of [api, site]) {
  test(origin + ' serves public reports with the original methods, filters and response headers', async () => {
    const report = await send(origin, 'analytics/v1/openapi.json');
    assert.equal(report.status, 200);
    assert.ok((await report.json()).paths['/api/analytics/v1/network']);
    assert.equal((await send(origin, 'analytics/v1/network?unknown=1')).status, 400);
    assert.equal((await send(origin, 'analytics/v1/network', { method: 'PUT' })).status, 405);
    assert.equal((await send(origin, 'analytics/live?period=bogus')).status, 400);
    assert.equal((await send(origin, 'registry/v1/catalog?unknown=1')).status, 400);
    assert.equal((await send(origin, 'registry/v1/catalog', { method: 'DELETE' })).headers.get('allow'), 'GET, HEAD');
    assert.equal((await send(origin, 'analytics/play', { method: 'OPTIONS' })).status, 403);
    assert.equal((await send(origin, 'analytics/delivery')).status, 405);
    assert.equal((await send(origin, 'analytics/meta')).status, 405);
    assert.equal((await send(origin, 'analytics/weekly')).headers.get('X-DotTape-Analytics'), 'disabled');
    assert.match((await send(origin, 'analytics/metrics')).headers.get('content-type'), /openmetrics/);
    const finance = await send(origin, 'finance/summary');
    assert.equal(finance.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await finance.json(), { base: null, cloudflare: null });
    assert.equal(await (await send(origin, 'finance/summary', { method: 'HEAD' })).text(), '');
    assert.equal((await send(origin, 'finance/summary', { method: 'POST' })).status, 405);
    for (const path of ['finance/summary/', 'registry/v1/catalog/', 'analytics/v1/unknown', 'analytics/metrics/extra']) {
      assert.equal((await send(origin, path)).status, 404);
    }
  });
}

test('direct API callers cannot use cookies or forwarded headers to reach site-only account operations', async () => {
  const headers = { origin: site, cookie: 'session=private', 'x-forwarded-host': 'dottape.dev' };
  const thread = await send(api, 'community/thread', { headers });
  assert.equal(thread.status, 200);
  assert.equal((await thread.json()).user, null);
  for (const path of ['identity', 'username', 'oauth/profile', 'auth/callback/apple', 'passkey/list', 'code']) {
    assert.equal((await send(api, 'community/' + path, { headers })).status, 404);
  }
  assert.equal((await send(api, 'community/thread', { headers, method: 'POST' })).status, 404);
  assert.equal((await send(site, 'community/identity', { headers: { origin: site } })).status, 401);
  assert.equal((await send(site, 'community/identity', { headers: { origin: api } })).status, 403);
});

test('same-origin consent and node application checks use the original URL', async () => {
  const env = {
    TELEMETRY_ENV: 'production', TELEMETRY_PRODUCTION: {}, TELEMETRY_LIMIT: {},
    NODE_INTAKE: 'on', NODE_LIMIT: {}, REGISTRY: {}, DB: {}, MODERATOR_EMAIL: 'mod@example.test',
    BETTER_AUTH_SECRET: crypto.randomUUID(),
  };
  assert.equal((await send(site, 'analytics/events/v1', {}, env)).status, 405);
  assert.equal((await send(api, 'analytics/events/v1', {}, env)).status, 405);
  const post = { method: 'POST', headers: { origin: site, 'sec-fetch-site': 'same-origin', cookie: 'dottape.meta=v1-yes' } };
  assert.equal((await send(api, 'analytics/meta', post, env)).status, 403);
  assert.equal((await send(api, 'registry/v1/applications', post, env)).status, 403);
  assert.equal((await send(site, 'registry/v1/applications', { method: 'POST', headers: { origin: api } }, env)).status, 403);
});

test('native telemetry uses the API host without enabling browser submissions there', async () => {
  const writes = [];
  const env = {
    TELEMETRY_ENV: 'production', TELEMETRY_LIMIT: { limit: () => ({ success: true }) },
    TELEMETRY_PRODUCTION: { writeDataPoint: point => writes.push(point) },
  };
  const submit = (data, headers = {}) => send(api, 'analytics/events/v1', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(data),
  }, env);
  for (const [platform, distribution] of [['ios', 'app_store'], ['android', 'play_store']]) {
    const data = { schemaVersion: 1, product: 'unstream', event: 'tape_completed', platform, distribution, completionPolicyVersion: 1 };
    assert.equal((await submit(data)).status, 204);
    assert.equal((await submit(data, { origin: api })).status, 403);
    assert.equal((await submit(data, { cookie: 'private' })).status, 403);
  }
  assert.equal((await submit({ schemaVersion: 1, product: 'dottape', event: 'tape_validation_succeeded',
    platform: 'web', distribution: 'web' }, { origin: api })).status, 403);
  assert.equal(writes.length, 2);
});

test('public API serves Unstream catalog, approved plays, signed node deliveries and live stats', async t => {
  const { db, DB } = communityDB(t);
  const schema = name => db.exec(readFileSync(new URL('./federation/' + name + '.sql', import.meta.url), 'utf8'));
  const { archive, edition, title, bytes } = demos[0];
  const now = Date.now(), expires = now + 86_400_000;
  schema('catalog');
  db.prepare("INSERT INTO editions VALUES (?, ?, '0.1')").run(edition, title);
  db.prepare("INSERT INTO archives VALUES (?, ?, NULL, 'wav', ?, 0)").run(archive, edition, bytes);
  db.prepare("INSERT INTO tracks VALUES (?, 'A', 1, 'a', 'First')").run(edition);
  for (const node of nodes) {
    db.prepare("INSERT INTO services VALUES (?, 'demo', 'node', ?, NULL, NULL, ?, 'ready', ?)").run(node.id, node.origin, expires, now);
    db.prepare("INSERT INTO replicas VALUES (?, ?, ?, ?, 'v1', ?)").run(node.id, archive, expires, now, now - 1);
  }
  schema('managed');
  schema('live');
  const env = { REGISTRY: DB, PLAY_LIMIT: { limit: () => ({ success: true }) }, DOTTAPE_PROOF_KEY: 'a'.repeat(64) };
  const headers = { origin: 'https://unstream.app' };
  const catalog = await send(api, 'registry/v1/catalog', { headers }, env);
  assert.equal(catalog.status, 200);
  assert.equal(catalog.headers.get('access-control-allow-origin'), '*');
  assert.equal((await catalog.json()).editions[0].digest, edition);
  const preflight = await send(api, 'analytics/play', { method: 'OPTIONS', headers }, env);
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), headers.origin);
  const post = (route, data, extra = {}) => send(api, 'analytics/' + route, {
    method: 'POST', headers: { 'content-type': 'application/json', ...extra }, body: JSON.stringify(data),
  }, env);
  assert.equal((await post('play', { archive, side: 'A', position: 1 }, headers)).status, 204);
  const origin = nodes[0].origin, nonce = 'b'.repeat(64);
  const signature = createHmac('sha256', env.DOTTAPE_PROOF_KEY).update(['dottape-delivery-v1', origin, archive, now, nonce].join('\n')).digest('hex');
  const delivery = { origin, archive, time: now, nonce, signature };
  assert.equal((await post('delivery', delivery)).status, 204);
  assert.equal((await post('delivery', delivery)).status, 409);
  assert.equal((await send(api, 'analytics/live', {}, env)).status, 200);
});

test('community stats read the existing service binding on the API host', async () => {
  let calls = 0;
  const env = { COMMUNITY_STATS: { fetch() { calls++; return new Response(null, { status: 503 }); } } };
  const response = await send(api, 'analytics/v1/community', {}, env);
  assert.equal(response.status, 200);
  assert.equal(calls, 1);
  assert.equal((await response.json()).availability, 'unavailable');
});

test('Hono does not create percent-encoded aliases for exact legacy routes', async () => {
  for (const origin of [api, site]) {
    for (const path of ['finance/%73ummary', 'registry/v1/catal%6fg', 'analytics/%77eekly']) {
      assert.equal((await send(origin, path)).status, 404, origin + '/' + path);
    }
    assert.equal((await send(origin, 'registry/v1/catalog?author=two%20words')).status, 503);
  }
});

test('Hono registers API handlers from its own workspace', () => {
  const routes = readFileSync(new URL('../apps/api/routes.mjs', import.meta.url), 'utf8');
  for (const [, path] of routes.matchAll(/from ['"]([^'"]+)['"]/g)) {
    assert.ok(path.startsWith('./'), 'Route handler outside apps/api: ' + path);
  }
});

test('only exact provider callbacks reach Hono, without browser credentials', async () => {
  const { default: edge } = await import('../apps/api/public.mjs');
  const forwarded = [];
  const backend = { fetch(request) {
    forwarded.push(request.clone());
    return app.fetch(request, {});
  } };
  const path = '/auth/callback/';
  const apple = { method: 'POST', headers: { origin: 'https://appleid.apple.com', cookie: 'private', authorization: 'private' },
    body: new URLSearchParams({ error: 'access_denied' }) };
  const google = { headers: { cookie: 'private', authorization: 'private' } };
  for (const [url, init] of [[api + path + 'apple', apple], [api + path + 'google?error=access_denied', google]]) {
    const response = await edge.fetch(new Request(url, init), { BACKEND: backend });
    assert.equal(response.status, 400);
    assert.match(response.headers.get('cache-control'), /no-store/);
    const sent = forwarded.pop();
    assert.equal(sent.url, url);
    assert.equal(sent.headers.has('cookie'), false);
    assert.equal(sent.headers.has('authorization'), false);
    if (init === apple) {
      assert.equal(sent.headers.get('origin'), apple.headers.origin);
      assert.equal((await sent.formData()).get('error'), 'access_denied');
    }
  }
  for (const [url, init] of [
    [site + path + 'apple', apple], [site + path + 'google', google],
    [api + path + 'apple', google], [api + path + 'google', apple],
    [api + path + 'google', { method: 'HEAD' }], [api + path + 'apple', { method: 'POST', body: 'invalid' }],
    [api + path + '%67oogle', google], [api + path + 'google/', google], [api + path + 'github', google],
  ]) {
    assert.equal((await edge.fetch(new Request(url, init), { BACKEND: backend })).status, 404, url);
    assert.equal((await app.fetch(new Request(url, init), {})).status, 404, url);
  }
  assert.equal(forwarded.length, 0);
});

test('the bound issuer runs before static assets on both provider callback paths', () => {
  const { assets } = JSON.parse(readFileSync(new URL('../apps/docs/wrangler.jsonc', import.meta.url), 'utf8'));
  for (const provider of ['apple', 'google']) {
    assert.ok(assets.run_worker_first.includes('/auth/callback/' + provider), provider);
  }
  assert.ok(!assets.run_worker_first.includes('/auth/*'));
});

test('only an explicitly configured HTTPS loopback site can exercise local account operations', async () => {
  const local = 'https://127.0.0.1:41234';
  const identity = (origin, configured) => send(origin, 'community/identity',
    { headers: { origin } }, { COMMUNITY_ORIGIN: configured });
  assert.equal((await identity(local, local)).status, 401);
  assert.equal((await identity(local)).status, 404);
  assert.equal((await identity(local, 'https://127.0.0.1:41235')).status, 404);
  for (const origin of [api, 'https://other.example', 'http://127.0.0.1:41234']) {
    assert.equal((await identity(origin, origin)).status, 404);
  }
});

test('OpenAPIHono keeps host-only operations out of the public registry', async () => {
  const doc = app.getOpenAPI31Document({ openapi: '3.1.0', info: { title: 'DotTape', version: '1' } });
  assert.deepEqual(Object.keys(doc.paths).filter(path => !path.startsWith('/api/analytics/')).sort(),
    ['/api/community/thread', '/api/finance/summary', '/api/registry/v1/catalog', '/v1/app', '/v1/catalog', '/v1/me']);
  assert.ok(!doc.paths['/api/analytics/meta']);
  const { threadRoute } = await import('../apps/api/community/routes.mjs');
  const response = await send(api, 'community/thread');
  const data = await response.json();
  assert.deepEqual(threadRoute.responses[200].content['application/json'].schema.parse(data), data);
  assert.equal((await send(api, 'community/thread?rfc=0001&rfc=0002')).status, 400);
});

test('raw body checks precede JSON parsing and expose no validator diagnostics', async () => {
  for (const [path, status] of [['analytics/play', 403], ['analytics/delivery', 503],
    ['analytics/events/v1', 404], ['analytics/meta', 403], ['community/code', 404]]) {
    const response = await send(api, path, { method: 'POST', body: 'not JSON' });
    assert.equal(response.status, status, path);
    assert.doesNotMatch(await response.text(), /Zod|issues|not JSON/);
  }
});
