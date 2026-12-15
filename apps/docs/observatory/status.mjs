const origins = { github: 'https://www.githubstatus.com', cloudflare: 'https://www.cloudflarestatus.com' };
const components = {
  cloudflare: {
    Workers: 'workers', 'Workers Assets': 'workers-assets', 'Workers KV': 'workers-kv',
    D1: 'd1', R2: 'r2', Pages: 'pages', Analytics: 'analytics', 'Web Analytics': 'web-analytics',
    'Authoritative DNS': 'dns', 'CDN/Cache': 'cdn',
  },
  github: {
    'Git Operations': 'git', 'API Requests': 'api', Issues: 'issues', 'Pull Requests': 'pull-requests',
    Actions: 'actions', Pages: 'pages',
  },
};
const indicators = ['none', 'minor', 'major', 'critical', 'maintenance'];
const states = ['operational', 'degraded_performance', 'partial_outage', 'major_outage', 'under_maintenance'];
const snapshot = (unit, description) => ({
  source: 'provider-status', category: 'infrastructure', unit, kind: 'snapshot', aggregation: 'last', quality: 'observed', description,
});

export const definitions = {
  provider_status: snapshot('status', 'Provider-reported indicator. 0 normal, 1 minor, 2 major, 3 critical, 4 maintenance.'),
  provider_component_status: snapshot('status', 'Provider component. 0 operational, 1 degraded, 2 partial outage, 3 major outage, 4 maintenance.'),
  provider_active_incidents: snapshot('incidents', 'Unresolved incidents listed in the provider summary.'),
  provider_scheduled_maintenance: snapshot('events', 'Upcoming and ongoing maintenance windows listed in the provider summary.'),
};

function event(row, kind, origin) {
  const maintenance = kind === 'maintenance';
  let start = Date.parse(maintenance ? row?.scheduled_for : row?.started_at ?? row?.created_at);
  const until = maintenance ? row?.scheduled_until : row?.resolved_at;
  const end = until == null ? null : Date.parse(until);
  // Backfilled GitHub notices can have a started_at later than resolved_at.
  if (!maintenance && end !== null && start > end) start = Date.parse(row.created_at);
  const updated = Date.parse(row?.updated_at);
  if (!Number.isFinite(start) || !Number.isFinite(updated) || (end !== null && (!Number.isFinite(end) || end < start)) ||
      typeof row.id !== 'string' || !/^[a-z0-9-]+$/i.test(row.id) || typeof row.name !== 'string' || typeof row.status !== 'string') return null;
  return { id: row.id, title: row.name, start, end, updated, kind, status: row.status, url: origin + '/incidents/' + row.id };
}

export async function collectStatus({ property: { id }, now, fetch, since }) {
  if (!Object.hasOwn(origins, id)) throw new Error('Unsupported provider');
  const origin = origins[id];
  const get = async name => (await fetch(origin + '/api/v2/' + name + '.json', {
    headers: { 'User-Agent': 'DotTape-Observatory/1.0 (+https://dottape.dev/)' },
  })).json();
  const summary = await get('summary');
  const result = { observations: [], incidents: [] };
  function add(metric, value, component) {
    if (value >= 0) result.observations.push({
      metric, value, start: now, end: now + 1, ...(component && { dimensions: { component } }),
    });
    else result.partial = true;
  }
  add('provider_status', indicators.indexOf(summary.status?.indicator));
  if (!Array.isArray(summary.components)) result.partial = true;
  else for (const item of summary.components) {
    if (Object.hasOwn(components[id], item.name)) add('provider_component_status', states.indexOf(item.status), components[id][item.name]);
  }

  // The summary covers active events which can fall outside the limited history feeds.
  const history = await Promise.allSettled([get('incidents'), get('scheduled-maintenances')]);
  const events = new Map();
  for (const [index, field] of ['incidents', 'scheduled_maintenances'].entries()) {
    const active = summary[field];
    const recent = history[index].value?.[field];
    if (Array.isArray(active)) add(index ? 'provider_scheduled_maintenance' : 'provider_active_incidents', active.length);
    else result.partial = true;
    if (!Array.isArray(recent)) result.partial = true;
    for (const list of [active, recent]) {
      if (!Array.isArray(list)) continue;
      for (const row of list) {
        const item = event(row, index ? 'maintenance' : 'incident', origin);
        if (!item) {
          result.partial = true;
          continue;
        }
        if (list === recent && item.updated < since && !events.has(item.id)) continue;
        if (!events.has(item.id) || events.get(item.id).updated < item.updated) events.set(item.id, item);
      }
    }
  }
  result.incidents = [...events.values()];
  return result;
}
