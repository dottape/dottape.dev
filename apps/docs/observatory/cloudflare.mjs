import { label as publicLabel } from './privacy.mjs';

const interval = 900_000;
const web = (unit, description, kind = 'counter', quality = 'sampled') => ({
  source: 'cloudflare-http', category: 'web', unit, description, kind, quality,
  aggregation: kind === 'ratio' ? 'mean' : 'sum',
});
const worker = (description, kind = 'counter', quality = 'sampled') => ({
  source: 'cloudflare-workers', category: 'infrastructure', description, kind, quality,
  unit: kind === 'ratio' ? 'ratio' : kind === 'gauge' ? 'ms' : 'invocations',
  aggregation: kind === 'ratio' ? 'mean' : kind === 'gauge' ? 'last' : 'sum',
});
const timings = { cpu: 'cpuTime', wall: 'wallTime', latency: 'requestDuration' };
const percentiles = [50, 95, 99];

export const definitions = {
  bot_requests: web('requests','Requests with a non-empty Cloudflare verified bot category. Other requests remain unclassified.'),
  bot_top_pages: web('requests','Verified bot 2xx HTML GET requests to selected public DotTape documents. Small cells and small residuals suppress the entire quarter-hour breakdown.'),
  bot_share: {...web('%','Verified requests as a percentage of the same bot breakdown, weighted by requests. Missing windows are omitted.','ratio'),aggregation:'weighted'},
  bot_categories: web('requests','Verified categories. A breakdown is withheld if any category falls below the threshold. AI Crawler alone does not establish training intent.'),
  http_requests: web('requests', 'Cloudflare eyeball requests to the configured host, including bots.'),
  http_top_pages: web('requests', 'Successful (2xx) HTML GET requests by allowlisted public document path, including bots. At least 10 per page per quarter hour. Query strings are excluded.'),
  http_embed_requests: web('requests', 'Successful (2xx) HTML GET requests to the exact embed document path, including bots. These requests do not establish playback or iframe use.'),
  http_visits: web('entries', 'Successful HTML responses from a direct link or another site at this host. Includes automated requests. Separate from browser visits.'),
  http_bytes: web('bytes', 'Response bytes sent at the edge.'),
  http_cached_bytes: web('bytes', 'Response bytes for cache hits only.'),
  http_cache_hit_ratio: web('ratio', 'Cache hits divided by all requests in the interval.', 'ratio', 'derived'),
  http_client_error_rate: web('ratio', '4xx share of requests in the interval.', 'ratio', 'derived'),
  http_server_error_rate: web('ratio', '5xx share of requests in the interval.', 'ratio', 'derived'),
  worker_invocations: worker('Worker invocations across all trigger types.'),
  worker_errors: worker('Invocations counted as errors by Cloudflare.'),
  worker_successes: worker('Invocations with a successful execution outcome, independent of HTTP response status.'),
  worker_error_rate: worker('Worker errors divided by invocations in the interval.', 'ratio', 'derived'),
  worker_limit_violations: worker('Invocations exceeding CPU or memory limits.'),
  worker_scheduled_errors: worker('Errors on cron invocations.'),
};
for (const [name, field] of Object.entries(timings)) {
  for (const p of percentiles) {
    definitions[`worker_${name}_p${p}`] = worker(`Latest 15-minute Cloudflare ${field} p${p}, converted from microseconds.`, 'gauge');
  }
}

const httpFields = {
  totals: 'count sum { edgeResponseBytes visits }',
  status: 'count',
  cache: 'count sum { edgeResponseBytes }',
  country: 'count',
  bot: 'count',
};
const documents = { ...httpFields, route: 'count', page: 'count' };
const botPaths = ['', '/it', '/fr', '/es'].flatMap(prefix =>
  ['/', '/manifesto/', '/principles/', '/spec/', '/spec/v0.1/', '/spec/v0.2/', '/examples/', '/open-analytics/']
    .map(path => prefix + path).filter(path => publicLabel('page', path) === path));
const workerFields = {
  totals: 'sum { requests errors }',
  outcome: 'sum { requests errors }',
  timing: `quantiles { ${Object.values(timings).flatMap(field => percentiles.map(p => field + 'P' + p)).join(' ')} }`,
};
const groups = {
  status: 'edgeResponseStatus', cache: 'cacheStatus', country: 'clientCountryName',
  bot: 'verifiedBotCategory', route: 'clientRequestPath', page: 'clientRequestPath', botPage: 'clientRequestPath', outcome: 'status eventType',
};
const limit = key => ['route', 'page'].includes(key) ? 1024 : 256;
const valid = n => Number.isFinite(n) && n >= 0;

async function collect({ property, env, now, fetch, since }, workers) {
  const id = workers ? env.OBS_CF_ACCOUNT_ID : env[property.zoneKey];
  const target = workers ? property.worker : property.host;
  if (!id || !target || !env.OBS_CF_TOKEN) throw new Error('Cloudflare configuration unavailable');
  const end = Math.floor(now / interval) * interval - interval;
  const start = since > 0 ? Math.max(end - 4 * interval, Math.floor(since / interval) * interval) : end - interval;
  if (start >= end) return { observations: [] };
  const scope = workers ? 'accounts' : 'zones';
  const dataset = workers ? 'workersInvocationsAdaptive' : 'httpRequestsAdaptiveGroups';
  const withEmbed = !workers && Boolean(property.embedPath);
  // A community URL can identify a discussion or an account flow. Never group it by path.
  const webFields = property.omitPaths ? httpFields : documents;
  const withBotPages = !workers && !property.omitPaths && property.id === 'docs' && target === 'dottape.dev';
  const regularFields = workers ? workerFields : withEmbed ? { ...webFields, embed: 'count' } : webFields;
  const fields = withBotPages ? { ...regularFields, botPage: 'count' } : regularFields;
  const filter = workers ? 'scriptName: $target' : `clientRequestHTTPHost: $target, requestSource: "eyeball",
    AND: [{clientRequestPath_notlike: "/health%"}, {clientRequestPath_notlike: "/api/analytics%"},
          {clientRequestPath_notlike: "/api/observatory%"}, {clientRequestPath_notlike: "/api/registry%"},
          {clientRequestPath_notlike: "/.well-known/%"}, {clientRequestPath_notlike: "/api/dottape/analytics%"}]`;
  async function query(keys) {
    const embed = keys.includes('embed');
    const documentFilter = `, clientRequestHTTPMethodName: "GET",
      edgeResponseStatus_geq: 200, edgeResponseStatus_lt: 300, edgeResponseContentTypeName: "html"`;
    const extra = { page: documentFilter, embed: ', clientRequestPath: $embedPath' + documentFilter,
      botPage: documentFilter + ', verifiedBotCategory_neq: "", clientRequestPath_in: ' + JSON.stringify(botPaths) };
    const selections = keys.map(key => `${key}: ${dataset}(limit: ${limit(key)},
      ${key === 'page' ? 'orderBy: [count_DESC],' : ''}
      filter: {datetime_geq: $start, datetime_lt: $end, ${filter}${extra[key] ?? ''}}) {
      dimensions { datetimeFifteenMinutes ${groups[key] ?? ''} } ${fields[key]}
    }`).join('\n');
    const response = await fetch('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.OBS_CF_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `query($id: string!, $target: string!, $start: Time!, $end: Time!${embed ? ', $embedPath: string!' : ''}) {
          viewer { ${scope}(filter: { ${workers ? 'accountTag' : 'zoneTag'}: $id }) { ${selections} } }
        }`,
        variables: { id, target, start: new Date(start).toISOString(), end: new Date(end).toISOString(),
          ...(embed && { embedPath: property.embedPath }) },
      }),
    });
    const { data, errors } = await response.json();
    return errors?.length ? null : data?.viewer?.[scope]?.[0];
  }
  // A denied filter invalidates the whole document. Try each document alias independently.
  let rows = await query(Object.keys(fields));
  if (rows === null && withBotPages) rows = await query(Object.keys(regularFields));
  if (rows === null && withEmbed) rows = await query(Object.keys(webFields));
  if (rows === null && !workers && !property.omitPaths) {
    const regular = Object.keys(webFields).filter(key => key !== 'page');
    if (withEmbed) rows = await query([...regular, 'embed']);
    if (rows === null) rows = await query(regular);
  }
  if (rows === null) rows = await query(['totals']);
  if (!Array.isArray(rows?.totals)) throw new Error('Cloudflare analytics unavailable');
  const observations = [];
  let partial = since > 0 && since < start;
  for (let time = start; time < end; time += interval) {
    const bucket = {};
    for (const key of Object.keys(fields)) {
      const list = rows[key];
      if (!Array.isArray(list) || list.length >= limit(key) || list.some(row => {
        const date = Date.parse(row?.dimensions?.datetimeFifteenMinutes);
        return !(date >= start && date < end && date % interval === 0);
      })) {
        partial = true;
        continue;
      }
      bucket[key] = list.filter(row => Date.parse(row.dimensions.datetimeFifteenMinutes) === time);
    }
    if (!bucket.totals?.length) continue;
    const add = (metric, value, dimensions, weight) => {
      if (!valid(value)) { partial = true; return; }
      observations.push({ metric, value, start: time, end: time + interval, ...(dimensions && { dimensions }), ...(weight && { weight }) });
    };
    if (workers) workerBucket(bucket, add);
    else httpBucket(bucket, add, Number(env.OBS_THRESHOLD));
  }
  return { observations, partial };
}

function distribution(rows, key, label, count, add, metric) {
  const counts = new Map();
  for (const row of rows) {
    const value = label(row.dimensions);
    if (value) counts.set(value, (counts.get(value) ?? 0) + count(row));
  }
  const entries = key === 'page' ? [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])) : counts;
  for (const [value, n] of entries) add(metric, n, { [key]: value });
}

function botPages(bucket, add, verified, threshold) {
  if (!bucket.botPage?.length || !bucket.page?.length) return;
  const minimum = Number.isSafeInteger(threshold) ? Math.max(10, threshold) : 10;
  const safe = n => n === 0 || n >= minimum;
  const seen = new Set();
  let total = 0;
  for (const { dimensions: {clientRequestPath: path}, count } of bucket.botPage) {
    if (!botPaths.includes(path) || seen.has(path) || !valid(count) || count < minimum) return;
    seen.add(path);
    // Both the all-traffic page and the overall verified count can be public.
    const pages = bucket.page.filter(r => r.dimensions.clientRequestPath === path);
    if (pages.length !== 1 || !valid(pages[0].count) || !safe(pages[0].count - count)) return;
    total += count;
  }
  if (safe(verified - total)) distribution(bucket.botPage, 'page', d => d.clientRequestPath, r => r.count, add, 'bot_top_pages');
}

function httpBucket(bucket, add, threshold) {
  const [{ count, sum }] = bucket.totals;
  add('http_requests', count);
  if (bucket.embed?.length) add('http_embed_requests', bucket.embed[0].count);
  if (bucket.page?.length && bucket.page.every(row => valid(row.count))) {
    const page = ({ clientRequestPath: path }) => publicLabel('page', path) === path ? path : null;
    distribution(bucket.page, 'page', page, row => row.count, add, 'http_top_pages');
  }
  add('http_bytes', sum?.edgeResponseBytes);
  add('http_visits', sum?.visits);
  const labels = {
    country: d => d.clientCountryName,
    route: d => publicLabel('route', d.clientRequestPath) ?? '/other',
    status: d => `${Math.floor(d.edgeResponseStatus / 100)}xx`,
    bot: d => d.verifiedBotCategory ? 'verified' : 'unclassified',
    cache: d => d.cacheStatus === 'hit' ? 'hit' : 'other',
  };
  for (const [key, label] of Object.entries(labels)) {
    const rows = bucket[key];
    if (!rows?.length || rows.some(row => !valid(row.count))) continue;
    if (key === 'bot' && rows.some(r => typeof r.dimensions.verifiedBotCategory !== 'string')) continue;
    distribution(rows, key, label, row => row.count, add, 'http_requests');
    const total = rows.reduce((n, row) => n + row.count, 0);
    if (!total) continue;
    const share = value => rows.reduce((n, row) => n + (label(row.dimensions) === value ? row.count : 0), 0) / total;
    if (key === 'bot') {
      const verified = rows.filter(r => label(r.dimensions) === 'verified');
      const n = verified.reduce((sum,r) => sum + r.count,0);
      add('bot_requests', n);
      add('bot_share', 100 * n / total, undefined, total);
      botPages(bucket, add, n, threshold);
      const categories = new Map([
        ['AI Crawler','ai-crawler'], ['AI Search','ai-search'], ['AI Assistant','ai-assistant'],
        ['Search Engine Crawler','search'], ['Monitoring & Analytics','monitoring'],
      ]);
      distribution(verified,'category',d => categories.get(d.verifiedBotCategory) ?? 'other-verified',
        row => row.count,add,'bot_categories');
    } else if (key === 'status') {
      add('http_client_error_rate', share('4xx'));
      add('http_server_error_rate', share('5xx'));
    } else if (key === 'cache') {
      const hits = rows.filter(row => label(row.dimensions) === 'hit');
      add('http_cache_hit_ratio', share('hit'));
      if (hits.every(row => valid(row.sum?.edgeResponseBytes))) {
        add('http_cached_bytes', hits.reduce((n, row) => n + row.sum.edgeResponseBytes, 0));
      }
    }
  }
}

function workerBucket(bucket, add) {
  const { requests, errors } = bucket.totals[0].sum ?? {};
  add('worker_invocations', requests);
  add('worker_errors', errors);
  if (requests > 0 && valid(errors)) add('worker_error_rate', errors / requests);
  const timingsRow = bucket.timing?.[0]?.quantiles;
  if (timingsRow) {
    for (const [name, field] of Object.entries(timings)) {
      for (const p of percentiles) {
        const value = timingsRow[field + 'P' + p];
        if (valid(value)) add(`worker_${name}_p${p}`, value / 1000);
      }
    }
  }
  const rows = bucket.outcome;
  if (!rows?.length || rows.some(row => !valid(row.sum?.requests))) return;
  const label = d => ['success', 'ok'].includes(d.status) ? 'ok' :
    ['exception', 'exceededCpu', 'exceededMemory', 'canceled'].includes(d.status) ? d.status : 'other';
  distribution(rows, 'outcome', label, row => row.sum.requests, add, 'worker_invocations');
  const matching = statuses => rows.reduce((n, row) => n + (statuses.includes(label(row.dimensions)) ? row.sum.requests : 0), 0);
  add('worker_successes', matching(['ok']));
  add('worker_limit_violations', matching(['exceededCpu', 'exceededMemory']));
  const cron = rows.filter(row => row.dimensions.eventType === 'cron');
  if (cron.length && cron.every(row => valid(row.sum.errors))) {
    add('worker_scheduled_errors', cron.reduce((n, row) => n + row.sum.errors, 0));
  }
}

export const collectHttp = options => collect(options, false);
export const collectWorkers = options => collect(options, true);
