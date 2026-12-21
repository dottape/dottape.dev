import { bins } from './network.mjs';
import { day, hour, intervals, dailySources } from './properties.mjs';
import { publicIncident, sanitize } from './privacy.mjs';

export const floor = (time, grain) => {
  const d = new Date(time);
  if (grain === 'month') return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
  const size = grain === 'day' ? day : hour;
  return Math.floor(time / size) * size;
};
export function next(time, grain) {
  if (grain !== 'month') return time + (grain === 'day' ? day : hour);
  const d = new Date(time);
  return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1);
}

function upsert(db, source, property, grain, start, collected, published, rows) {
  // The two daily endpoints can fail independently. Retain the successful
  // sibling when GitHub corrects one series or a ranking arrives later.
  const payload = source === 'github-traffic' && grain === 'day' ? `(
    SELECT json_group_array(json(item)) FROM (
      SELECT value AS item FROM json_each(excluded.payload)
      UNION ALL
      SELECT value FROM json_each(obs_buckets.payload)
        WHERE json_extract(value,'$.metric') NOT IN
          (SELECT json_extract(value,'$.metric') FROM json_each(excluded.payload))
    ))` : 'excluded.payload';
  return db.prepare(`INSERT INTO obs_buckets VALUES(?,?,?,?,?,?,?,?)
    ON CONFLICT(source,property,grain,start) DO UPDATE SET collected=excluded.collected,
      published=excluded.published,payload=${payload},dirty=excluded.dirty
    WHERE excluded.collected>=obs_buckets.collected AND excluded.payload<>obs_buckets.payload`)
    .bind(source,property,grain,start,collected,published,JSON.stringify(rows),Number(grain !== 'month'));
}

export function statements(db, source, property, result, definitions, now, threshold) {
  const groups = new Map(), writes = [];
  const rows = sanitize(result.observations, source, definitions, threshold);
  for (const row of rows) {
    // Daily traffic is re-read and corrected in place. Rolling rankings are
    // published once per non-overlapping 14-day window.
    const traffic = source === 'github-traffic';
    const daily = dailySources.includes(source) && (!traffic || row.end-row.start === day);
    const size = daily ? day : intervals[source] * 1000;
    if (source === 'github-traffic' && !daily && Math.floor(now / size) % 56 !== 0) continue;
    const start = Math.floor((daily || source.startsWith('cloudflare-') ? row.start : now) / size) * size;
    const key = traffic || daily ? 'day:' + floor(start,'day') : 'raw:' + start;
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(row);
  }
  for (const [key, values] of groups) {
    const [grain,start] = key.split(':');
    writes.push(upsert(db,source,property,grain,Number(start),now,now,values));
  }
  if (source === 'network' && property !== 'network') {
    const sample = rows.find(row=>row.metric==='network_availability');
    if (sample?.value === 0) {
      // Only a completed failed probe can open an interval. Do not invent a
      // recovery while the verifier is offline.
      writes.push(db.prepare(`INSERT INTO obs_incidents
        SELECT ?,?,'network','Node not ready',?,NULL,'observed','',?,'incident'
        WHERE NOT EXISTS (SELECT 1 FROM obs_incidents WHERE property=? AND source='network' AND end IS NULL)
        ON CONFLICT(property,id) DO NOTHING`).bind(property,'probe-'+sample.start,now,now,property));
    } else if (sample) {
      writes.push(db.prepare(`UPDATE obs_incidents SET end=?,updated=?,status='recovered'
        WHERE property=? AND source='network' AND end IS NULL AND start<?`).bind(now,now,property,now));
    }
  }
  for (const item of (result.incidents ?? []).slice(0,150)) {
    const event = publicIncident(property,item);
    if (!event || source !== 'provider-status') continue;
    writes.push(db.prepare(`INSERT INTO obs_incidents VALUES(?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(property,id) DO UPDATE SET title=excluded.title,start=excluded.start,end=excluded.end,
      updated=excluded.updated,status=excluded.status WHERE excluded.updated>obs_incidents.updated`)
      .bind(property,event.id,source,event.title,event.start,event.end,event.status,event.url,event.updated,event.kind));
  }
  return writes;
}

// A later snapshot can withhold one gauge while updating its siblings.
// Carry its own collection time through both read-time and stored rollups.
export function readBucket(cell,definitions) {
  const rows = JSON.parse(cell.payload);
  for (const row of rows) {
    if (definitions[row.metric]?.aggregation==='last') row.collectedAt ??= cell.collected;
  }
  return rows;
}

// Composable sufficient statistics. Daily uniques, cumulative counters and
// overlapping windows use last. Never average precomputed percentiles.
export function aggregate(rows, definitions) {
  const groups = new Map();
  for (const row of rows) {
    const key = row.metric + JSON.stringify(row.dimensions);
    const prev = groups.get(key), method = definitions[row.metric].aggregation;
    if (!prev) { groups.set(key,{...row, samples:row.samples ?? 1}); continue; }
    const n = row.samples ?? 1, total = prev.samples + n;
    if (method === 'last') {
      if (row.end >= prev.end) groups.set(key,{...row,samples:total});
      else prev.samples = total;
      continue;
    }
    if (method === 'weighted') {
      const weight = prev.weight + row.weight;
      prev.value = (prev.value * prev.weight + row.value * row.weight) / weight;
      prev.weight = weight;
    } else if (method === 'p95') {
      const histogram = r => r.histogram ?? bins.map(bin => Number(bin === r.value));
      const incoming = histogram(row);
      prev.histogram = histogram(prev).map((count,i) => count + incoming[i]);
      let rank = Math.ceil(0.95 * total);
      prev.value = bins[prev.histogram.findIndex(count => (rank -= count) <= 0)];
    } else prev.value = method === 'sum' ? prev.value + row.value : method === 'max' ? Math.max(prev.value,row.value)
      : (prev.value * prev.samples + row.value * n) / total;
    prev.completeness = (prev.completeness * prev.samples + row.completeness * n) / total;
    prev.samples = total;
    prev.start = Math.min(prev.start,row.start);
    prev.end = Math.max(prev.end,row.end);
    if (prev.quality !== row.quality) prev.quality = 'estimated';
  }
  return [...groups.values()];
}

// Repair a bounded set of closed buckets, including late arrivals. Mark only
// the exact inputs read. An overlapping collector leaves its newer rows dirty.
export async function rollup(db, definitions, now) {
  for (const [grain,target] of [['raw','hour'],['hour','day'],['day','month']]) {
    const cutoff = floor(now,target);
    const pending = await db.prepare(`SELECT source,property,start FROM obs_buckets
      WHERE dirty=1 AND grain=? AND start<? ORDER BY start LIMIT 600`).bind(grain,cutoff).all();
    const seen = new Set(), writes = [];
    for (const {source,property,start:time} of pending.results) {
      const start = floor(time,target), end = next(start,target);
      const key = [source,property,start].join('/');
      if (seen.has(key)) continue;
      seen.add(key);
      const {results} = await db.prepare(`SELECT payload,collected FROM obs_buckets
        WHERE source=? AND property=? AND grain=? AND start>=? AND start<? ORDER BY start`)
        .bind(source,property,grain,start,end).all();
      if (!results.length) continue;
      const latest = Math.max(...results.map(r => r.collected));
      const rows = aggregate(results.flatMap(r => readBucket(r,definitions)),definitions);
      writes.push(upsert(db,source,property,target,start,latest,now,rows),
        db.prepare('UPDATE obs_buckets SET dirty=0 WHERE source=? AND property=? AND grain=? AND start>=? AND start<? AND collected<=? AND dirty=1')
          .bind(source,property,grain,start,end,latest));
      if (seen.size >= 24) break;
    }
    if (writes.length) await db.batch(writes);
  }
  if (new Date(now).getUTCHours() === 3 && new Date(now).getUTCMinutes() < 5) {
    await db.batch([['raw',7],['hour',90],['day',731]].map(([grain,days]) =>
      db.prepare(`DELETE FROM obs_buckets WHERE grain=? AND start<? AND dirty=0
        AND NOT (source='github-traffic' AND grain='day')`).bind(grain,now-days*day)));
  }
}
