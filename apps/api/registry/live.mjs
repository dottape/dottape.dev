import { demos, nodes, players, playGrant } from '../../docs/registry/pins.mjs';

const hour = 3600000;
const day = 24 * hour;
const periods = ['live','today','7d','30d','12m','all'];
const slot = (ms, width) => new Date(ms).toISOString().slice(0, width);
const iso = bucket => bucket + ({ 7: '-01T00:00:00Z', 10: 'T00:00:00Z', 13: ':00:00Z' })[bucket.length];
const zero = () => ({ listens: 0, downloads: 0 });
const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Access-Control-Allow-Origin': '*' };

function range(period, now) {
  const date = new Date(now);
  if (period === 'live' || period === 'today') {
    const hours = period === 'live' ? 23 : date.getUTCHours();
    return { grain: 'hour', start: slot(now - hours * hour, 13), end: slot(now, 13) };
  }
  if (['7d','30d','90d','365d'].includes(period)) {
    return { grain: 'day', start: slot(now - (parseInt(period, 10) - 1) * day, 10), end: slot(now, 10) };
  }
  const first = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - 11, 1);
  return { grain: 'month', start: period === 'all' ? '' : slot(first, 7), end: slot(now, 7) };
}

function timeline({ start, end, grain }) {
  const series = new Map();
  const cursor = new Date(iso(start));
  while (slot(cursor, end.length) <= end) {
    const key = slot(cursor, end.length);
    series.set(key, { bucket: iso(key), ...zero() });
    if (grain === 'month') cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    else cursor.setTime(cursor.getTime() + (grain === 'hour' ? hour : day));
  }
  return series;
}

// Public authorization is independent of short-lived network health. Restrict
// all reads to the deployment pins and currently approved reporting grants.
export async function snapshot(db, period, now) {
  const selected = range(period, now);
  const recent = slot(now - 6 * day, 10);
  const prior = slot(now - 13 * day, 10);
  const today = slot(now, 10);
  const [grants, tracks, credits, counts] = (await db.batch([
    db.prepare(`SELECT r.node,r.archive,r.analytics_from,s.origin,a.edition,a.bytes
      FROM replicas r JOIN services s ON s.id=r.node JOIN archives a ON a.sha256=r.archive
      WHERE s.purpose='node' AND s.verified_until>? AND r.grant_until>? AND r.analytics_from<=?
        AND r.checked_at IS NOT NULL`).bind(now, now, now),
    db.prepare(`SELECT edition,side,position,title FROM tracks WHERE edition IN (?,?,?)
      AND (edition<>? OR (position-1)%?=0) ORDER BY edition,side,position`)
      .bind(...demos.map(d => d.edition), demos[2].edition, demos[2].segmentsPerTrack),
    db.prepare(`SELECT DISTINCT c.edition,c.side,c.position,p.profile,p.display_name FROM credits c
      JOIN parties p ON c.edition=p.edition AND p.local_id=c.party
      WHERE c.side IS NOT NULL AND p.profile IS NOT NULL`),
    db.prepare(`SELECT * FROM live_counts WHERE (grain=? AND bucket BETWEEN ? AND ?)
      OR (grain='day' AND bucket BETWEEN ? AND ?)`).bind(selected.grain, selected.start, selected.end, prior, today),
  ])).map(item => item.results);

  const active = new Map();
  const byNode = new Map();
  const byPlayer = new Map();
  const rows = new Map();
  const authors = new Map();
  const add = (kind, id, name, detail = '') => {
    const key = kind + '/' + id;
    if (!rows.has(key)) rows.set(key, { kind, id, name, detail, ...zero(), growth: 0 });
    return rows.get(key);
  };
  if (period === 'all') selected.start = selected.end;
  for (const grant of grants) {
    const pin = demos.find(d => d.archive === grant.archive && d.edition === grant.edition && d.bytes === grant.bytes);
    if (!pin || !nodes.some(n => n.id === grant.node && n.origin === grant.origin)) continue;
    active.set(grant.node + '/' + grant.archive, { pin, from: grant.analytics_from });
    if (period === 'all') {
      const first = slot(grant.analytics_from, 7);
      if (first < selected.start) selected.start = first;
    }
    add('edition', pin.edition, pin.title, pin.profile);
    byNode.set(grant.node, { id: grant.node, downloads: 0 });
    if (grant.node !== playGrant) continue;
    for (const player of players) byPlayer.set(player.counter, { id: player.id, listens: 0 });
    const size = pin.segmentsPerTrack ?? 1;
    for (const track of tracks) {
      if (track.edition !== pin.edition) continue;
      const position = Math.ceil(track.position / size);
      const id = [pin.edition, track.side, position].join('/');
      add('track', id, track.title, pin.title + ' · ' + track.side + position);
      const linked = new Set();
      for (const c of credits) {
        if (c.edition !== pin.edition || c.side !== track.side || Math.ceil(c.position / size) !== position ||
            !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(c.profile)) continue;
        linked.add(add('author', c.profile, c.display_name || c.profile));
      }
      authors.set(id, linked);
    }
  }

  const series = timeline(selected);
  const totals = zero();
  const unassigned = zero();
  for (const cell of counts) {
    // On play cells the legacy node column identifies a reporting client.
    // On downloads it identifies the server that delivered the archive.
    const source = cell.side ? byPlayer.get(cell.node) : byNode.get(cell.node);
    if (!source) continue;
    const grant = active.get((cell.side ? playGrant : cell.node) + '/' + cell.archive);
    if (!grant || cell.bucket < slot(grant.from, cell.bucket.length)) continue;
    const edition = grant.pin.edition;
    const id = [edition, cell.side, cell.position].join('/');
    const affected = [rows.get('edition/' + edition)];
    if (cell.side) {
      const track = rows.get('track/' + id);
      if (!track) continue;
      affected.push(track, ...authors.get(id));
    }
    const metric = cell.side ? 'listens' : 'downloads';
    const amount = cell.amount;
    if (!Number.isSafeInteger(amount) || amount < 1) throw new Error('Invalid public aggregate');
    if (cell.grain === 'day' && cell.side && cell.bucket >= prior) {
      for (const row of affected) row.growth += cell.bucket >= recent ? amount : -amount;
    }
    const point = cell.grain === selected.grain && series.get(cell.bucket);
    if (point) point[metric] += amount;
    // Where the full eligible part of a day fits inside the hour range, use
    // the daily count once. Preserve the cutover difference outside the bars.
    const hourly = selected.grain === 'hour';
    const cellDay = cell.bucket.slice(0, 10);
    const entireDay = hourly && (cellDay === today || (cellDay === selected.start.slice(0, 10) &&
      (selected.start.endsWith('T00') || slot(grant.from, 13) >= selected.start)));
    if (entireDay && point) unassigned[metric] -= amount;
    const dailyTotal = entireDay && cell.grain === 'day';
    if (dailyTotal) unassigned[metric] += amount;
    if (!dailyTotal && (!point || entireDay)) continue;
    totals[metric] += amount;
    source[metric] += amount;
    for (const row of affected) row[metric] += amount;
  }
  if (unassigned.listens < 0 || unassigned.downloads < 0) throw new Error('Inconsistent counters');
  return { status: 'live', asOf: new Date(now).toISOString(), period, totals, unassigned,
    deliveries: nodes.map(n => byNode.get(n.id)).filter(Boolean), players: [...byPlayer.values()],
    series: [...series.values()], rows: [...rows.values()] };
}

export async function live(request, db, now = Date.now()) {
  const params = new URL(request.url).searchParams;
  const period = params.get('period') ?? 'live';
  if (!['GET','HEAD'].includes(request.method)) return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
  if (!periods.includes(period) || params.size > 1 || (params.size && !params.has('period'))) {
    return new Response(null, { status: 400, headers });
  }
  try {
    const data = await snapshot(db, period, now);
    return new Response(request.method === 'HEAD' ? null : JSON.stringify(data), {
      headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' },
    });
  } catch { return new Response(null, { status: 503, headers }); }
}

export function allTimeMetrics({ totals, rows }) {
  const lines = [];
  for (const metric of ['listens','downloads']) {
    const name = 'dottape_all_time_' + metric;
    lines.push('# TYPE ' + name + ' gauge', '# HELP ' + name + ' Eligible public ' + metric + ' since activation.',
      name + '{kind="network",id="all"} ' + totals[metric]);
    for (const row of rows) {
      if (metric === 'downloads' && row.kind !== 'edition') continue;
      lines.push(name + '{kind="' + row.kind + '",id="' + row.id + '"} ' + row[metric]);
    }
  }
  return lines.join('\n') + '\n';
}
