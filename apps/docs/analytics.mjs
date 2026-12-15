const weekMs = 7 * 86400000;
const id = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const editionId = /^[a-f0-9]{64}$/;
const trackId = /^[a-f0-9]{64}\/[AB]\/[1-9][0-9]*$/;

function requireValid(condition) {
  if (!condition) throw new Error('Invalid analytics data.');
}

function exact(record, fields) {
  requireValid(record && typeof record === 'object' && !Array.isArray(record) &&
    Reflect.ownKeys(record).length === fields.length && fields.every(field => Object.hasOwn(record, field)));
}

function matches(value, pattern) {
  return typeof value === 'string' && pattern.test(value);
}

function monday(week) {
  requireValid(matches(week, /^\d{4}-\d{2}-\d{2}$/));
  const date = new Date(week + 'T00:00:00Z');
  requireValid(date.getUTCDay() === 1 && date.toISOString().slice(0, 10) === week);
  return date.getTime();
}

// The caller supplies the complete revision history and a trusted synchronous
// public-catalog lookup. Only already aggregated counts enter this function.
export function openAnalytics(reports, eligible, now = Date.now()) {
  requireValid(Array.isArray(reports) && typeof eligible === 'function' && Number.isSafeInteger(now));
  const latest = new Map();
  const revisions = new Map();
  for (const report of reports) {
    exact(report, ['node', 'edition', 'side', 'position', 'week', 'revision', 'listens']);
    const { node, edition, side, position, week, revision, listens } = report;
    requireValid(matches(node, id) && matches(edition, editionId) && (side === 'A' || side === 'B') &&
      Number.isSafeInteger(position) && position > 0 && monday(week) + weekMs <= now &&
      Number.isSafeInteger(revision) && revision > 0 && Number.isSafeInteger(listens) && listens >= 0);
    const key = [node, edition, side, position, week].join('/');
    const revisionKey = key + '/' + revision;
    if (revisions.has(revisionKey) && revisions.get(revisionKey) !== listens) {
      throw new Error('Conflicting analytics revision.');
    }
    revisions.set(revisionKey, listens);
    if ((latest.get(key)?.revision ?? 0) < revision) latest.set(key, report);
  }

  const totals = new Map();
  function add(kind, id, week, count) {
    const key = [kind, id, week].join('/');
    const listens = (totals.get(key)?.listens ?? 0) + count;
    requireValid(Number.isSafeInteger(listens));
    totals.set(key, { kind, id, week, listens });
  }
  for (const { node, edition, side, position, week, listens } of latest.values()) {
    const track = eligible(node, edition, side, position, week);
    if (track === null) continue;
    requireValid(Array.isArray(track?.authors));
    add('edition', edition, week, listens);
    add('track', [edition, side, position].join('/'), week, listens);
    for (const author of new Set(track.authors)) {
      requireValid(matches(author, id));
      add('author', author, week, listens);
    }
  }
  return [...totals.keys()].sort().map(key => totals.get(key))
    .filter(row => row.listens >= 20)
    .map(row => ({ ...row, listens: row.listens - row.listens % 10 }));
}

export function openMetrics(rows, downloads) {
  requireValid(Array.isArray(rows));
  const lines = [
    '# TYPE dottape_weekly_listens gauge',
    '# HELP dottape_weekly_listens Rounded qualifying track plays in a closed UTC week.',
  ];
  const seen = new Set();
  for (const row of rows) {
    exact(row, ['kind', 'id', 'week', 'listens']);
    const { kind, id: value, week, listens } = row;
    requireValid((kind === 'edition' && matches(value, editionId) ||
      kind === 'track' && matches(value, trackId) || kind === 'author' && matches(value, id)) &&
      Number.isSafeInteger(listens) && listens >= 20 && listens % 10 === 0);
    monday(week);
    const labels = `kind="${kind}",id="${value}",week="${week}"`;
    requireValid(!seen.has(labels));
    seen.add(labels);
    lines.push(`dottape_weekly_listens{${labels}} ${listens}`);
  }
  if (downloads !== undefined) {
    requireValid(Array.isArray(downloads));
    lines.push('# TYPE dottape_weekly_downloads gauge',
      '# HELP dottape_weekly_downloads Rounded full public file deliveries in a closed UTC week.');
    for (const row of downloads) {
      exact(row, ['kind', 'id', 'week', 'downloads']);
      requireValid(row.kind === 'edition' && matches(row.id, editionId) &&
        Number.isSafeInteger(row.downloads) && row.downloads >= 20 && row.downloads % 10 === 0);
      monday(row.week);
      const labels = `id="${row.id}",week="${row.week}"`;
      requireValid(!seen.has(labels));
      seen.add(labels);
      lines.push(`dottape_weekly_downloads{${labels}} ${row.downloads}`);
    }
  }
  return [...lines, '# EOF', ''].join('\n');
}

// Only validated, closed-week public aggregates can reach either export.
export function analyticsResponse(request, snapshot, now = Date.now()) {
  const headers = new Headers({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
  if (!['GET', 'HEAD'].includes(request.method)) {
    headers.set('Allow', 'GET, HEAD');
    return new Response(null, { status: 405, headers });
  }
  try {
    let rows = [];
    let downloads;
    let status = 'disabled';
    if (snapshot !== undefined) {
      exact(snapshot, Object.hasOwn(snapshot, 'downloads') ? ['expiresAt', 'rows', 'downloads'] : ['expiresAt', 'rows']);
      requireValid(Number.isSafeInteger(snapshot.expiresAt));
      if (snapshot.expiresAt > now) {
        rows = snapshot.rows;
        downloads = snapshot.downloads;
        status = 'published';
      } else status = 'expired';
    }
    const metrics = openMetrics(rows, downloads); // Validate every field before either representation.
    requireValid([...rows, ...(downloads ?? [])].every(row => monday(row.week) + weekMs <= now));
    const scrape = new URL(request.url).pathname.endsWith('/metrics');
    headers.set('Content-Type', scrape
      ? 'application/openmetrics-text; version=1.0.0; charset=utf-8'
      : 'application/json; charset=utf-8');
    headers.set('X-DotTape-Analytics', status);
    const body = scrape ? metrics : JSON.stringify({ status, rows, downloads });
    return new Response(request.method === 'HEAD' ? null : body, { headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
