import test from 'node:test';
import assert from 'node:assert/strict';
import site from '../apps/docs/worker.mjs';

const api = 'https://api.dottape.dev';
const apex = 'https://dottape.dev';
test('the backend uses Hono for both hosts and never serves site assets or account operations on the public API', async () => {
  const env = { ASSETS: { fetch: () => new Response('private site fallback') } };
  for (const path of ['/', '/sign-in', '/api/community/identity', '/api/community/code', '/api/analytics/metrics/extra']) {
    const result = await site.fetch(new Request(api + path), env, {});
    assert.equal(result.status, 404, path);
    assert.doesNotMatch(await result.text(), /private site fallback/);
  }
  for (const origin of [api, apex]) {
    const result = await site.fetch(new Request(origin + '/api/finance/summary'), env, {});
    assert.equal(result.status, 200);
    assert.deepEqual(await result.json(), { base: null, cloudflare: null });
    assert.equal((await site.fetch(new Request(origin + '/api/finance/%73ummary'), env, {})).status, 404);
  }
});

test('the public Worker forwards only API paths on its exact domain to the bound backend', async () => {
  const edge = await import('../apps/api/public.mjs').catch(() => null);
  assert.ok(edge?.default?.fetch, 'public API ingress missing');
  const seen = [];
  const env = { BACKEND: { async fetch(req) {
    seen.push([req.method, req.url, await req.text()]);
    return new Response(null, {status:204});
  } } };
  for (const url of [api + '/', apex + '/api/community/thread', api + '/api/community/oauth/profile', api + '/api%2Fcommunity/thread']) {
    assert.equal((await edge.default.fetch(new Request(url),env)).status,404);
  }
  const url = api + '/api/analytics/delivery';
  const res = await edge.default.fetch(new Request(url,{method:'POST', body:'delivery'}),env);
  assert.equal(res.status,204);
  assert.deepEqual(seen,[['POST',url,'delivery']]);
});
