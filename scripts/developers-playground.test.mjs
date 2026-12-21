import test from 'node:test';
import assert from 'node:assert/strict';
import { api } from '../apps/api/index.mjs';
import { operations, readURL, sample } from '../apps/developers/src/playground/model.mjs';
import { labels } from '../apps/developers/src/playground/labels.mjs';

const spec = await (await api.request('https://api.dottape.dev/openapi.json')).json();
const entries = operations(spec);

test('the playground exposes each public operation once and resolves response references', () => {
  assert.equal(entries.length, Object.values(spec.paths).reduce((count, item) => count + Object.keys(item).length, 0));
  assert.equal(new Set(entries.map(entry => entry.id)).size, entries.length);
  for (const entry of entries) {
    assert.equal(entry.id, spec.paths[entry.path][entry.method.toLowerCase()].operationId);
    if (entry.read) assert.equal(readURL(entry.method, entry.path, []).proxy, entry.path.replace(/^\/api\//, '/_play/'));
    else assert.throws(() => readURL(entry.method, entry.path, []));
    if (entry.body) {
      assert.ok(entry.example);
      for (const field of entry.body.required) assert.ok(Object.hasOwn(entry.example, field));
    }
  }
  const overview = entries.find(entry => entry.id === 'overview');
  assert.ok(overview.params.find(p => p.name === 'period').schema.enum.includes('7d'));
  assert.deepEqual(overview.responses[0].media[0].schema, spec.components.schemas.AnalyticsSnapshot);
  assert.ok(entries.find(entry => entry.id === 'overviewHead').responses.every(r => !r.media.length));
});

test('app endpoints show credential placeholders without enabling live requests', () => {
  for (const path of ['/v1/me', '/v1/app', '/v1/catalog']) {
    const entry = entries.find(item => item.path === path);
    assert.equal(entry.read, false);
    assert.ok(entry.reference.endsWith('https://api.dottape.dev' + path));
    assert.ok(entry.reference.includes(path === '/v1/me' ? '$ACCESS_TOKEN' : '$DOTTAPE_API_KEY'));
    assert.throws(() => readURL('GET', path, []));
  }
});

test('same-origin reads omit blank inputs and encode query strings in URLs and shell samples', () => {
  const values = [['author', "A & B's"], ['node', '']];
  const path = '/api/registry/v1/catalog';
  assert.equal(readURL('GET', path, values).proxy, '/_play/registry/v1/catalog?author=A+%26+B%27s');
  assert.equal(sample('HEAD', path, values), "curl -I 'https://api.dottape.dev/api/registry/v1/catalog?author=A+%26+B%27s'");
  for (const path of ['//example.org/', '/api/../login', '/api/a%2Fb', '/api/a?url=x', '/api//a', '/api/a#hash']) {
    assert.throws(() => readURL('GET', path, []));
  }
});

test('the four playground locales preserve identifiers and translate the documented responses', () => {
  for (const lang of ['en', 'fr', 'es', 'it']) {
    const t = labels(lang);
    assert.ok(t.search && t.send && t.exampleOnly && t.error);
    assert.equal(t.describe('getCatalog'), 'getCatalog');
    if (lang !== 'en') for (const { responses } of entries) {
      for (const { description } of responses) assert.notEqual(t.describe(description), description);
    }
  }
});

import { play } from '../apps/developers/public-api.mjs';

test('playground proxy accepts only documented reads and never forwards browser credentials', async () => {
  const env = {ASSETS: {fetch: async () => Response.json(spec)}};
  let calls = 0;
  const mock = async (url, init) => {
    calls++;
    assert.equal(url, 'https://api.dottape.dev/api/registry/v1/catalog');
    assert.equal(init.redirect, 'manual');
    assert.deepEqual(init.headers, {Accept: 'application/json'});
    return Response.json({}, {headers: {'Set-Cookie':'untrusted=value'}});
  };
  const send = (path, method = 'GET') => play(new Request('https://developers.dottape.dev/_play/' + path,
    {method, headers:{Cookie:'session=private', Authorization:'Bearer private'}}), env, mock);
  const catalog = 'registry/v1/catalog';
  for (const path of ['private','%2Fexample.org',catalog+'?url=http://example.org','analytics/play']) {
    assert.ok((await send(path)).status >= 400);
  }
  assert.equal((await send(catalog,'POST')).status, 405);
  const result = await send(catalog);
  assert.equal(result.status, 200);
  assert.equal(result.headers.has('Set-Cookie'), false);
  assert.equal(calls, 1);
});
