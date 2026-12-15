import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../apps/docs/worker.mjs';

const origin = 'https://dottape.dev';
const url = origin + '/api/analytics/meta';
const headers = {
  Origin: origin, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json',
  Cookie: 'language=it; dottape.meta=v1-yes; _fbp=private', 'User-Agent': 'Test browser',
  'CF-Connecting-IP': '192.0.2.1', Referer: origin + '/ph/?private=yes',
};
const event = { path: '/ph/', event: 'PageView', id: crypto.randomUUID() };
const env = { META_CAPI_TOKEN: 'test-secret', META_LIMIT: { limit: async () => ({ success: true }) } };

function post({ target = url, change = {}, body = JSON.stringify(event), bindings = env } = {}) {
  return worker.fetch(new Request(target, { method: 'POST', headers: { ...headers, ...change }, body }), bindings);
}

test('Meta only receives consented launch events with a canonical URL and matching browser UUID', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({ events_received: 1 }));
  for (const [path, name] of [['/ph/', 'PageView'], ['/it/ph/', 'StudioClick'], ['/fr/ph/', 'ProductHuntClick'], ['/es/ph/', 'PageView']]) {
    const id = crypto.randomUUID();
    const before = Math.floor(Date.now() / 1000);
    const response = await post({ body: JSON.stringify({ event: name, id, path }) });
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    const [endpoint, init] = mock.mock.calls.at(-1).arguments;
    assert.equal(endpoint, 'https://graph.facebook.com/v27.0/1465042739047922/events');
    assert.equal(init.redirect, 'error');
    assert.equal(init.method, 'POST');
    assert.equal(init.headers.Authorization, 'Bearer test-secret');
    const body = JSON.parse(init.body);
    const time = body.data[0].event_time;
    assert.ok(Number.isInteger(time) && before <= time && time <= Math.floor(Date.now() / 1000));
    assert.deepEqual(body, { data: [{
      event_name: name, event_time: time, event_id: id, action_source: 'website', event_source_url: origin + path,
      user_data: { client_ip_address: '192.0.2.1', client_user_agent: 'Test browser' },
    }] });
  }
  assert.equal(mock.mock.callCount(), 4);
});

test('Meta fails closed for invalid consent, source, payload, configuration or quota', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => { throw Error('unexpected'); });
  assert.equal((await worker.fetch(new Request(url), env)).status, 405);
  for (const Cookie of ['', 'dottape.meta=v1-no', 'otherdottape.meta=v1-yes', 'dottape.meta=v1-yes; dottape.meta=v1-no']) {
    assert.equal((await post({ change: { Cookie } })).status, 403);
  }
  for (const change of [{ Origin: 'https://studio.dottape.dev' }, { 'Sec-Fetch-Site': 'same-site' }, { 'Sec-Fetch-Site': '' }]) {
    assert.equal((await post({ change })).status, 403);
  }
  assert.equal((await post({ target: 'http://localhost/api/analytics/meta' })).status, 403);
  assert.equal((await post({ change: { 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal((await post({ change: { 'CF-Connecting-IP': '' } })).status, 400);
  assert.equal((await post({ change: { 'User-Agent': '' } })).status, 400);
  for (const patch of [{ path: '/community/' }, { path: '/ph/?key=secret' }, { event: 'Purchase' },
    { id: 'visitor' }, { id: [event.id] }, { event_time: 1 }, { email: 'private' }]) {
    assert.equal((await post({ body: JSON.stringify({ ...event, ...patch }) })).status, 400);
  }
  for (const body of ['{', 'null', ' '.repeat(512) + JSON.stringify(event)]) {
    assert.equal((await post({ body })).status, 400);
  }
  assert.equal((await post({ bindings: { ...env, META_CAPI_TOKEN: '' } })).status, 503);
  assert.equal((await post({ bindings: { ...env, META_LIMIT: null } })).status, 503);
  const limit = async () => ({ success: false });
  assert.equal((await post({ bindings: { ...env, META_LIMIT: { limit } } })).status, 429);
  assert.equal(mock.mock.callCount(), 0);
});

test('Meta errors never expose upstream data or credentials', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => { throw Error('private'); });
  for (const outcome of [async () => new Response('private', { status: 400 }),
    async () => Response.json({ events_received: 0 }), async () => Response.json({ events_received: 1, large: 'x'.repeat(4096) }),
    async () => { throw Error('private'); }]) {
    mock.mock.mockImplementation(outcome);
    const response = await post();
    assert.equal(response.status, 502);
    assert.equal(await response.text(), '');
  }
});
