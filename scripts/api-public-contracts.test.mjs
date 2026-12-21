import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { publicRoutes, eventBody } from '../apps/api/public-contracts.mjs';
import { catalog } from '../apps/api/registry/catalog.mjs';
import { live } from '../apps/api/registry/live.mjs';
import { analyticsResponse } from '../apps/api/analytics.mjs';
import { summary } from '../apps/api/finance/sync.mjs';
import { communityDB } from './helpers/community-db.mjs';

const request = path => new Request('https://api.dottape.dev/api/' + path);
const contract = (path, method = 'get') =>
  publicRoutes.find(route => route.path === '/api/' + path && route.method === method);

test('public read contracts parse real responses from an empty registry and disabled sources', async t => {
  const { db, DB } = communityDB(t);
  for (const name of ['catalog', 'managed', 'live']) {
    db.exec(readFileSync(new URL('./federation/' + name + '.sql', import.meta.url), 'utf8'));
  }
  for (const [path, response] of [
    ['registry/v1/catalog', await catalog(request('registry/v1/catalog'), DB)],
    ['analytics/live', await live(request('analytics/live'), DB)],
    ['analytics/weekly', analyticsResponse(request('analytics/weekly'))],
    ['analytics/metrics', analyticsResponse(request('analytics/metrics'))],
    ['finance/summary', Response.json(await summary({}))],
  ]) {
    assert.equal(response.status, 200);
    const type = response.headers.get('content-type').split(';')[0];
    const value = type === 'application/json' ? await response.json() : await response.text();
    const schema = contract(path).responses[200].content[type].schema;
    assert.deepEqual(schema.parse(value), value);
  }
});

test('public filters reject duplicate, blank and unknown values before a database read', async () => {
  for (const query of ['?author=x&author=y', '?author=%20', '?constructor=x', '?__proto__=x']) {
    assert.equal((await catalog(request('registry/v1/catalog' + query))).status, 400);
  }
  for (const query of ['?period=12m&period=all', '?period=', '?unexpected=live']) {
    assert.equal((await live(request('analytics/live' + query))).status, 400);
  }
});

test('event contract requires a matching channel and forbids ID fields and unrelated policy versions', () => {
  const event = { schemaVersion: 1, product: 'studio', platform: 'web', distribution: 'web', event: 'tape_export_succeeded' };
  const schema = contract('analytics/events/v1', 'post').request.body.content['application/json'].schema;
  assert.equal(schema, eventBody);
  assert.deepEqual(schema.parse(event), event);
  for (const extra of [{ user: 'id' }, { product: 'dottape' }, { platform: 'ios' }, { completionPolicyVersion: 1 }]) {
    assert.equal(schema.safeParse({ ...event, ...extra }).success, false);
  }
});
