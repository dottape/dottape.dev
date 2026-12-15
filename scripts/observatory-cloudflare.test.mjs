import assert from 'node:assert/strict';
import test from 'node:test';
import { collectHttp, collectWorkers, definitions } from '../apps/docs/observatory/cloudflare.mjs';

const now = Date.parse('2026-12-15T12:06:00Z');
const start = Date.parse('2026-12-15T11:30:00Z');
const end = Date.parse('2026-12-15T11:45:00Z');
const property = { zoneKey: 'OTHER_ZONE', worker: 'private-script', host: 'public.example' };
const env = { OBS_CF_TOKEN: 'secret', OTHER_ZONE: 'private-zone', OBS_CF_ACCOUNT_ID: 'private-account' };
const row = (dimensions, count, sum) => ({
  dimensions: { datetimeFifteenMinutes: new Date(start).toISOString(), ...dimensions }, count, sum,
});
const http = {
  totals: [row({}, 100, { visits: 2, edgeResponseBytes: 1234 })],
  status: [row({ edgeResponseStatus: 200 }, 80), row({ edgeResponseStatus: 404 }, 15), row({ edgeResponseStatus: 500 }, 5)],
  cache: [row({ cacheStatus: 'hit' }, 75, { edgeResponseBytes: 876 }), row({ cacheStatus: 'none' }, 25)],
  country: [row({ clientCountryName: 'IT' }, 100)],
  bot: [row({ verifiedBotCategory: 'AI Crawler' }, 10), row({ verifiedBotCategory: '' }, 90)],
  route: [row({ clientRequestPath: '/spec/v0.1/?secret' }, 30), row({ clientRequestPath: '/it/spec/private' }, 25),
    row({ clientRequestPath: '/admin/secret' }, 45)],
};
const response = (rows, scope = 'zones') => Response.json({ data: { viewer: { [scope]: [rows] } }, errors: null });
const value = (result, metric, dimensions = {}) => result.observations.find(o =>
  o.metric === metric && JSON.stringify(o.dimensions ?? {}) === JSON.stringify(dimensions))?.value;

test('HTTP isolates host and zone, uses completed UTC periods and groups only safe sections', async () => {
  const result = await collectHttp({ property, env, now, fetch: async (url, init) => {
    assert.equal(url, 'https://api.cloudflare.com/client/v4/graphql');
    assert.equal(init.headers.Authorization, 'Bearer secret');
    const { query, variables } = JSON.parse(init.body);
    assert.deepEqual(variables, { id: env.OTHER_ZONE, target: property.host,
      start: new Date(start).toISOString(), end: new Date(end).toISOString() });
    assert.match(query, /clientRequestHTTPHost: \$target/);
    assert.match(query, /requestSource: "eyeball"/);
    assert.match(query, /clientRequestPath_notlike: "\/health%"/);
    assert.doesNotMatch(query, /clientIP|userAgent|clientReferer|secret|public.example/);
    return response(http);
  } });
  assert.equal(result.partial, false);
  assert.equal(value(result, 'http_requests'), 100);
  assert.equal(value(result, 'http_requests', { route: '/spec' }), 55);
  assert.equal(value(result, 'http_requests', { bot: 'verified' }), 10);
  assert.equal(value(result, 'http_visits'), 2);
  assert.equal(value(result, 'http_client_error_rate'), 0.15);
  assert.equal(value(result, 'http_server_error_rate'), 0.05);
  assert.equal(value(result, 'http_cache_hit_ratio'), 0.75);
  assert.equal(value(result, 'http_cached_bytes'), 876);
  assert.doesNotMatch(JSON.stringify(result), /secret|private|admin/);
  assert.ok(result.observations.every(o => o.start === start && o.end === end && definitions[o.metric]));
});

test('Workers separate successful outcomes, scheduled failures and resource limits, converting µs to ms', async () => {
  const result = await collectWorkers({ property, env, now, fetch: async (_, init) => {
    const { query, variables } = JSON.parse(init.body);
    assert.equal(variables.id, env.OBS_CF_ACCOUNT_ID);
    assert.equal(variables.target, property.worker);
    assert.match(query, /workersInvocationsAdaptive/);
    return response({
      totals: [row({}, null, { requests: 20, errors: 3 })],
      outcome: [row({ status: 'success', eventType: 'fetch' }, null, { requests: 17, errors: 0 }),
        row({ status: 'exceededCpu', eventType: 'cron' }, null, { requests: 2, errors: 2 }),
        row({ status: 'exception', eventType: 'fetch' }, null, { requests: 1, errors: 1 })],
      timing: [{ ...row({}), quantiles: { cpuTimeP50: 321, wallTimeP95: 5678, requestDurationP99: null } }],
    }, 'accounts');
  } });
  assert.equal(value(result, 'worker_successes'), 17);
  assert.equal(value(result, 'worker_error_rate'), 0.15);
  assert.equal(value(result, 'worker_limit_violations'), 2);
  assert.equal(value(result, 'worker_scheduled_errors'), 2);
  assert.equal(value(result, 'worker_invocations', { outcome: 'ok' }), 17);
  assert.equal(value(result, 'worker_cpu_p50'), 0.321);
  assert.equal(value(result, 'worker_wall_p95'), 5.678);
  assert.equal(value(result, 'worker_latency_p99'), undefined);
  assert.doesNotMatch(JSON.stringify(result), /private|secret/);
});

test('GraphQL errors fall back once to core metrics and never expose provider details', async () => {
  let calls = 0;
  const error = () => Response.json({ errors: [{ message: 'secret' }] });
  const result = await collectHttp({ property, env, now, fetch: async (_, init) => {
    if (++calls === 1) return error();
    assert.doesNotMatch(JSON.parse(init.body).query, /verifiedBotCategory/);
    return response({ totals: [row({}, 0, { visits: null, edgeResponseBytes: 0 })] });
  } });
  assert.equal(calls, 2);
  assert.equal(result.partial, true);
  assert.equal(value(result, 'http_requests'), 0);
  assert.equal(value(result, 'http_visits'), undefined);
  assert.equal(value(result, 'http_cache_hit_ratio'), undefined);
  await assert.rejects(collectWorkers({ property, env, now, fetch: error }), /^Error: Cloudflare analytics unavailable$/);
});

test('backfill is bounded, ignores truncated groups, does not fill empty windows with zero', async () => {
  const result = await collectHttp({ property, env, now, since: start - 86_400_000, fetch: async (_, init) => {
    assert.equal(Date.parse(JSON.parse(init.body).variables.start), end - 3_600_000);
    return response({ ...http, status: Array(256).fill(http.status[0]) });
  } });
  assert.equal(result.partial, true);
  assert.equal(value(result, 'http_client_error_rate'), undefined);
  assert.ok(result.observations.every(o => o.start === start));
  assert.deepEqual(await collectHttp({ property, env, now, since: end }), { observations: [] });
  await assert.rejects(collectHttp({ property, env: {}, now }), /configuration unavailable/);
});
