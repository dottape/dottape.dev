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
  page: [],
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

test('GraphQL errors fall back to regular groups then core metrics and never expose provider details', async () => {
  let calls = 0;
  const error = () => Response.json({ errors: [{ message: 'secret' }] });
  const result = await collectHttp({ property, env, now, fetch: async (_, init) => {
    if (++calls <= 2) return error();
    assert.doesNotMatch(JSON.parse(init.body).query, /verifiedBotCategory/);
    return response({ totals: [row({}, 0, { visits: null, edgeResponseBytes: 0 })] });
  } });
  assert.equal(calls, 3);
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

test('only the configured host requests sampled 2xx HTML GET counts for the exact embed document', async () => {
  const player = { ...property, embedPath: '/embed/v1/' };
  const result = await collectHttp({ property: player, env, now, fetch: async (_, init) => {
    const { query, variables } = JSON.parse(init.body);
    assert.equal(variables.embedPath, player.embedPath);
    const [regular, embed] = query.split('embed: httpRequestsAdaptiveGroups');
    assert.doesNotMatch(regular, /clientRequestPath:/);
    assert.match(embed, /clientRequestPath: \$embedPath,/);
    assert.match(embed, /clientRequestHTTPMethodName: "GET"/);
    assert.match(embed, /edgeResponseStatus_geq: 200, edgeResponseStatus_lt: 300/);
    assert.match(embed, /edgeResponseContentTypeName: "html"/);
    return response({ ...http, embed: [row({}, 12)] });
  } });
  assert.equal(result.partial, false);
  assert.equal(value(result, 'http_embed_requests'), 12);
  assert.equal(value(result, 'http_requests'), 100);
  assert.equal(definitions.http_embed_requests.quality, 'sampled');
  assert.equal(definitions.http_embed_requests.aggregation, 'sum');
  const empty = await collectHttp({ property: player, env, now, fetch: async () => response({ ...http, embed: [] }) });
  assert.equal(value(empty, 'http_embed_requests'), undefined);
  const ordinary = await collectHttp({ property, env, now, fetch: async (_, init) => {
    assert.doesNotMatch(init.body, /embed/);
    return response(http);
  } });
  assert.equal(value(ordinary, 'http_embed_requests'), undefined);
});

test('a denied embed alias preserves regular HTTP distributions and marks the report partial', async () => {
  let calls = 0;
  const result = await collectHttp({ property: { ...property, embedPath: '/embed/v1/' }, env, now, fetch: async (_, init) => {
    if (++calls === 1) return Response.json({ errors: [{ message: 'denied' }] });
    assert.doesNotMatch(init.body, /embed/);
    assert.match(init.body, /verifiedBotCategory/);
    return response(http);
  } });
  assert.equal(calls, 2);
  assert.equal(result.partial, true);
  assert.equal(value(result, 'http_embed_requests'), undefined);
  assert.equal(value(result, 'http_requests', { bot: 'verified' }), 10);
  assert.equal(value(result, 'http_cache_hit_ratio'), 0.75);
});

test('page rankings accept only public document paths and omit all identifiers', async () => {
  const page = [row({ clientRequestPath: '/' }, 11), row({ clientRequestPath: '/spec/' }, 20),
    row({ clientRequestPath: '/admin/secret' }, 99), row({ clientRequestPath: '/spec/private-id/' }, 100),
    row({ clientRequestPath: '/user/1234' }, 20), row({ clientRequestPath: '/spec/?token=secret' }, 42)];
  const result = await collectHttp({ property, env, now, fetch: async (_, init) => {
    const [regular, pages] = JSON.parse(init.body).query.split('page: httpRequestsAdaptiveGroups');
    assert.doesNotMatch(regular, /edgeResponseContentTypeName:/);
    assert.match(pages, /orderBy: \[count_DESC\]/);
    assert.match(pages, /clientRequestHTTPHost: \$target, requestSource: "eyeball"/);
    assert.match(pages, /clientRequestHTTPMethodName: "GET"/);
    assert.match(pages, /edgeResponseStatus_geq: 200, edgeResponseStatus_lt: 300/);
    assert.match(pages, /edgeResponseContentTypeName: "html"/);
    assert.match(pages, /dimensions \{ datetimeFifteenMinutes clientRequestPath \} count/);
    return response({ ...http, page });
  } });
  assert.equal(result.partial, false);
  assert.deepEqual(result.observations.filter(o => o.metric === 'http_top_pages').map(o => [o.dimensions, o.value]),
    [[{ page: '/spec/' }, 20], [{ page: '/' }, 11]]);
  assert.doesNotMatch(JSON.stringify(result), /secret|admin|private-id|1234(?=\/)/);
  assert.equal(definitions.http_top_pages.quality, 'sampled');
  assert.equal(definitions.http_top_pages.aggregation, 'sum');
});

test('page filter denial preserves regular and embed observations', async () => {
  const result = await collectHttp({ property: { ...property, embedPath: '/embed/v1/' }, env, now, fetch: async (_, init) => {
    if (init.body.includes('page: httpRequestsAdaptiveGroups')) return Response.json({ errors: [{ message: 'denied' }] });
    assert.match(init.body, /embed: httpRequestsAdaptiveGroups/);
    const { page, ...regular } = http;
    return response({ ...regular, embed: [row({}, 20)] });
  } });
  assert.equal(result.partial, true);
  assert.equal(value(result, 'http_embed_requests'), 20);
  assert.equal(value(result, 'http_requests', { bot: 'verified' }), 10);
  assert.ok(result.observations.every(o => o.metric !== 'http_top_pages'));
});

test('a capped document list is withheld instead of publishing incomplete rankings', async () => {
  const page = Array(1024).fill(row({ clientRequestPath: '/' }, 2));
  const result = await collectHttp({ property, env, now, fetch: async () => response({ ...http, page }) });
  assert.equal(result.partial, true);
  assert.equal(value(result, 'http_requests'), 100);
  assert.ok(result.observations.every(o => o.metric !== 'http_top_pages'));
});

test('community traffic uses the DotTape zone without reading path dimensions, including on retry', async () => {
  const {byProperty} = await import('../apps/docs/observatory/properties.mjs');
  const property = byProperty.get('community-site');
  assert.equal(byProperty.get('service-community-site').worker,'dottape-openheard');
  assert.equal(byProperty.get('player').zoneKey,'OBS_ZONE_UNSTREAM');
  let calls = 0;
  const result = await collectHttp({property, env:{...env,OBS_ZONE_DOTTAPE:'zone-dt'},now,fetch:async (_,init)=>{
    const {query,variables} = JSON.parse(init.body);
    assert.equal(variables.id,'zone-dt');
    assert.equal(variables.target,'community.dottape.dev');
    assert.match(query,/clientRequestPath_notlike: "\/api\/dottape\/analytics%"/);
    assert.doesNotMatch(query,/dimensions\s*\{[^}]*clientRequestPath|\b(page|route):/);
    if (++calls === 1) return Response.json({errors:[{}]});
    return response(http);
  }});
  assert.equal(calls,2);
  assert.equal(value(result,'http_requests'),100);
  assert.ok(result.observations.every(o=>!o.dimensions?.route && !o.dimensions?.page));
});

test('verified categories use only a complete provider breakdown, with complementary suppression',async()=>{
  const {sanitize} = await import('../apps/docs/observatory/privacy.mjs');
  const batch = async bot => {
    const result = await collectHttp({property,env,now,fetch:async()=>response({...http,bot})});
    return sanitize(result.observations,'cloudflare-http',definitions).filter(o=>o.metric.startsWith('bot_'));
  };
  const clean = await batch(http.bot);
  assert.deepEqual(clean.map(r=>r.value),[10,10,10]);
  assert.equal(clean[2].dimensions.category,'ai-crawler');
  const small = await batch([row({verifiedBotCategory:'AI Search'},18),row({verifiedBotCategory:'AI Assistant'},2)]);
  assert.deepEqual(small.map(r=>r.metric),['bot_requests','bot_share']);
  assert.deepEqual(await batch([row({},42)]),[]);
  assert.deepEqual(await batch([]),[]);
  assert.deepEqual((await batch([row({verifiedBotCategory:''},99)])).map(r=>r.value),[0,0]);
});

const docsProperty = { ...property, id: 'docs', host: 'dottape.dev' };
const pathRow = (clientRequestPath, count) => row({clientRequestPath}, count);
const botTraffic = {
  ...http,
  page: [pathRow('/', 40), pathRow('/it/spec/v0.2/', 30)],
  bot: [row({verifiedBotCategory: 'AI Crawler'}, 60), row({verifiedBotCategory: ''}, 40)],
  botPage: [pathRow('/', 10), pathRow('/it/spec/v0.2/', 20)],
};

test('verified bot pages require allowlisted public documents and successful HTML GETs', async () => {
  const result = await collectHttp({ property: docsProperty, env, now, fetch: async (_, init) => {
    const {query, variables} = JSON.parse(init.body);
    assert.equal(variables.target, 'dottape.dev');
    const alias = query.split('botPage: httpRequestsAdaptiveGroups')[1];
    assert.match(alias, /clientRequestHTTPMethodName: "GET"/);
    assert.match(alias, /edgeResponseStatus_geq: 200, edgeResponseStatus_lt: 300, edgeResponseContentTypeName: "html"/);
    assert.match(alias, /verifiedBotCategory_neq: "", clientRequestPath_in: \[.*"\/it\/spec\/v0.2\/"/);
    assert.doesNotMatch(alias, /community|accounts|private|clientRequestQuery/);
    return response(botTraffic);
  }});
  assert.equal(result.partial, false);
  assert.deepEqual(result.observations.filter(o => o.metric === 'bot_top_pages').map(o => [o.dimensions, o.value]),
    [[{page:'/it/spec/v0.2/'},20], [{page:'/'},10]]);
  assert.equal(definitions.bot_top_pages.quality, 'sampled');
});

test('small cells, unsafe paths, duplicates and residuals withhold the complete bot page family', async () => {
  for (const change of [
    {botPage: [pathRow('/', 9), pathRow('/it/spec/v0.2/', 20)]},
    {botPage: [...botTraffic.botPage, pathRow('/?private', 10)]},
    {botPage: [...botTraffic.botPage, pathRow('/', 10)]},
    {botPage: [pathRow('/', 35)]},
    {bot: [row({verifiedBotCategory:'AI Crawler'}, 32)]},
    {bot: [row({verifiedBotCategory:'AI Crawler'}, 25)]},
    {page: []},
    {bot: []},
    {threshold: 15},
  ]) {
    const result = await collectHttp({property: docsProperty, env: {...env, OBS_THRESHOLD: change.threshold}, now,
      fetch: async () => response({...botTraffic, ...change})});
    assert.ok(result.observations.every(o => o.metric !== 'bot_top_pages'));
    assert.equal(value(result, 'http_requests'), 100);
    assert.doesNotMatch(JSON.stringify(result), /private/);
  }
});

test('bot pages are docs-only and unsupported filtering preserves regular groups', async () => {
  for (const candidate of [property, {...property, id:'docs'}, {...docsProperty,id:'other'}, {...docsProperty,omitPaths:true}, docsProperty]) {
    let calls = 0;
    const result = await collectHttp({property:candidate, env, now, fetch: async (_,init) => {
      calls++;
      if (init.body.includes('botPage:')) {
        assert.equal(candidate, docsProperty);
        assert.equal(calls, 1);
        return Response.json({errors:[{message:'denied'}]});
      }
      return response(http);
    }});
    assert.equal(calls, candidate === docsProperty ? 2 : 1);
    assert.equal(result.partial, candidate === docsProperty);
    assert.equal(value(result, 'bot_requests'), 10);
    assert.ok(result.observations.every(o => o.metric !== 'bot_top_pages'));
  }
});
