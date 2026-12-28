import test from 'node:test';
import assert from 'node:assert/strict';
import site from '../apps/docs/worker.mjs';
import edge from '../apps/api/public.mjs';

const origin = 'https://api.dottape.dev';
const read = (path, method = 'GET') => edge.fetch(new Request(origin + path, { method }), {
  BACKEND: { fetch: request => site.fetch(request, {}, {}) },
});

test('the public contract covers only API operations and resolves all schema references', async () => {
  const response = await read('/openapi.json');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /application\/json/);
  assert.equal(response.headers.get('access-control-allow-origin'), '*');
  assert.equal(response.headers.has('set-cookie'), false);
  const doc = await response.json();
  assert.equal(doc.openapi, '3.1.0');
  assert.deepEqual(doc.servers, [{ url: origin }]);
  const reports = await (await read('/api/analytics/v1/openapi.json')).json();
  assert.equal(Object.keys(reports.paths).length, 18);
  const paths = [...Object.keys(reports.paths), '/api/registry/v1/catalog', '/api/finance/summary',
    '/api/community/thread', '/v1/me', '/v1/app', '/v1/catalog', ...['weekly','live','metrics','play','delivery','events/v1'].map(p => '/api/analytics/' + p)];
  assert.deepEqual(Object.keys(doc.paths).sort(), paths.sort());
  const ids = new Set();
  for (const [path, methods] of Object.entries(doc.paths)) {
    if (reports.paths[path]) assert.deepEqual(methods.get, reports.paths[path].get);
    if (methods.get && path.startsWith('/api/') && path !== '/api/community/thread') {
      assert.ok(methods.head);
      assert.equal(methods.head.responses[200].content, undefined);
    }
    for (const operation of Object.values(methods)) {
      assert.ok(operation.operationId && !ids.has(operation.operationId));
      ids.add(operation.operationId);
    }
  }
  for (const path of ['/v1/me', '/v1/app', '/v1/catalog']) {
    assert.deepEqual(Object.keys(doc.paths[path]), ['get']);
    assert.deepEqual(doc.paths[path].get.security, path === '/v1/me' ? [{ AccountOAuth: ['profile'] }] : [{ AppKey: [] }]);
  }
  const { AccountOAuth, AppKey } = doc.components.securitySchemes;
  assert.equal(AppKey.scheme, 'bearer');
  assert.deepEqual(Object.keys(AccountOAuth.flows.authorizationCode.scopes).sort(), ['alias', 'members:read', 'memberships:read', 'organization-profiles:read', 'organizations:read', 'profile']);
  const profile = doc.paths['/v1/me'].get.responses[200].content['application/json'].schema;
  assert.deepEqual(profile.required, ['subject']);
  assert.deepEqual(Object.keys(profile.properties).sort(), ['alias', 'organizations', 'subject']);
  const organization = profile.properties.organizations.items;
  assert.deepEqual(organization.required, ['id', 'name']);
  assert.deepEqual(Object.keys(organization.properties.members.items.properties).sort(), ['id','role']);
  assert.equal(AccountOAuth.flows.authorizationCode.authorizationUrl, 'https://auth.dottape.dev/oauth/authorize');
  assert.equal(AccountOAuth.flows.authorizationCode.tokenUrl, 'https://auth.dottape.dev/oauth/token');
  assert.deepEqual(doc.paths['/v1/catalog'].get.responses[200].content, doc.paths['/api/registry/v1/catalog'].get.responses[200].content);
  assert.deepEqual(Object.keys(doc.paths['/api/community/thread']), ['get']);
  assert.ok(doc.paths['/api/analytics/play'].post.requestBody.required);
  assert.ok(doc.paths['/api/analytics/events/v1'].options);
  for (const [, ref] of JSON.stringify(doc).matchAll(/"\$ref":"#\/([^"]+)"/g)) {
    assert.ok(ref.split('/').reduce((value, key) => value?.[key], doc), ref);
  }
  const head = await read('/openapi.json', 'HEAD');
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
});

test('the public document has one exact read-only route through the gateway', async () => {
  for (const path of ['/openapi.json/', '/openapi%2ejson', '/api/openapi.json']) {
    assert.equal((await read(path)).status, 404);
  }
  for (const method of ['POST', 'DELETE', 'PUT']) assert.equal((await read('/openapi.json', method)).status, 404);
  const other = new Request('https://dottape.dev/openapi.json');
  assert.equal((await edge.fetch(other, {})).status, 404);
});

test('the bound Worker receives the exact document path before the static 404 page', async () => {
  const { readFileSync } = await import('node:fs');
  const { assets } = JSON.parse(readFileSync(new URL('../apps/docs/wrangler.jsonc', import.meta.url), 'utf8'));
  assert.ok(assets.run_worker_first.includes('/openapi.json'));
  assert.ok(!assets.run_worker_first.includes('/*'));
  const otherHost = await site.fetch(new Request('https://dottape.dev/openapi.json'), {
    ASSETS: { fetch: () => new Response('site fallback', { status: 404 }) },
  }, {});
  assert.equal(otherHost.status, 404);
  assert.equal(await otherHost.text(), 'site fallback');
});
