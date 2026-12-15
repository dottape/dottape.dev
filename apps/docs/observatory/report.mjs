import { snapshot } from '../registry/live.mjs';
import { definitions } from './model.mjs';
import { day,hour,intervals,properties,publicProperties,sources } from './properties.mjs';
import { floor,next,aggregate } from './buckets.mjs';

export const ranges = { '24h':day, '7d':7*day, '30d':30*day, '90d':90*day, '1y':365*day, all:Infinity };
const dailySources = ['github-traffic','referrals','cloudflare-zone'];
const highlights = ['music_listens','music_downloads','network_nodes','network_ready','network_availability',
  'http_requests','http_visits','zone_unique_visitors','github_stars','github_views','provider_status','provider_active_incidents','worker_errors'];
const notes = ['HTTP requests include automation. Adaptive datasets can be sampled.',
  'Missing probes are excluded. Both nodes use Cloudflare.', 'Unique visitors cannot be added across days.',
  'Incident overlap does not establish cause.'];
const categories = ['music','network','web','github','infrastructure'];

function freshness(job, now) {
  if (!job?.success) return 'unavailable';
  if (now-job.success > 3*intervals[job.source]*1000) return 'stale';
  if (job.state === 'insufficient_data') return job.state;
  return ['available','running'].includes(job.state) ? 'available' : 'partial';
}

function windowStart(period,now) {
  if (period === 'all') return 0;
  const grain = period === '24h' ? 'hour' : 'day';
  return next(floor(now,grain),grain)-ranges[period];
}

async function musicRows(db,period,now,start) {
  const view = await snapshot(db,({'24h':'live','1y':'365d'})[period] ?? period,now);
  if (!view.rows.length) return [];
  return Object.entries(view.totals).map(([name,value]) => ({
    metric:'music_'+name, property:'music', source:'music', unit:definitions['music_'+name].unit,
    value, dimensions:{}, quality:'exact', start:start || Date.parse(view.series[0]?.bucket), end:now,
    collectedAt:now, publishedAt:now, availability:'available', completeness:1,
  }));
}

// Read the selected resolution plus the unrolled tail. A completed parent
// takes precedence until the next repair pass incorporates a late correction.
async function history(db,ids,selected,grain,start,now,health) {
  const levels = ['raw','hour','day','month'].slice(0,['raw','hour','day','month'].indexOf(grain)+1);
  const query = levels.map((level,i) => {
    const parent = levels[i+1];
    const column = parent === 'month' ? "unixepoch(start/1000,'unixepoch','start of month')*1000"
      : parent === 'day' ? 'start/86400000*86400000' : 'start/3600000*3600000';
    const pending = parent ? ` AND ((dirty=1 AND NOT EXISTS (SELECT 1 FROM obs_buckets parent
      WHERE parent.source=b.source AND parent.property=b.property AND parent.grain='${parent}'
        AND parent.start=(${column.replaceAll('start/', 'b.start/')})))
        OR ${column.replaceAll('start/', 'b.start/')} < ${Number(start)})` : '';
    return `SELECT source,property,start,collected,published,payload FROM obs_buckets b
      WHERE grain='${level}' AND property IN (${ids.map(()=>'?').join(',')}) AND start>=? AND start<=?${pending}`;
  });
  const result = await db.prepare(query.join(' UNION ALL ')+' ORDER BY start DESC LIMIT 1501')
    .bind(...levels.flatMap(()=>[...ids,start,now])).all();
  const buckets = new Map(), rows = [];
  for (const cell of result.results.slice(0,1500)) {
    const time = floor(cell.start,grain);
    const key = [cell.property,cell.source,time].join('/');
    if (!buckets.has(key)) buckets.set(key,{...cell,time,batch:[]});
    const group = buckets.get(key);
    group.batch.push(...JSON.parse(cell.payload).filter(r => selected.has(r.metric)));
  }
  for (const {source,property,collected,published,time,batch} of buckets.values()) {
    const state = health.find(h => h.source===source && h.property===property)?.availability;
    for (const row of aggregate(batch,definitions)) {
      const {metric,dimensions,quality,value,samples} = row;
      const duration = Math.max(0,Math.min(next(time,grain),now) - Math.max(start,time));
      const spacing = dailySources.includes(source) ? day : intervals[source]*1000;
      const expected = Math.max(1,Math.ceil(duration/spacing));
      const completeness = Math.min(1,samples/expected)*row.completeness;
      let availability = state === 'stale' ? 'stale' : state === 'partial' || completeness<1 ? 'partial' : 'available';
      if (state !== 'stale' && metric === 'network_availability' && samples < 2) availability = 'insufficient_data';
      rows.push({metric,source,property,unit:definitions[metric].unit,value,dimensions,quality,
        start:row.start,end:Math.min(now,row.end),collectedAt:collected,publishedAt:published,availability,completeness,samples});
    }
  }
  return {rows,limited:result.results.length>1500};
}

export async function report(db, resource, filters, now) {
  const {period,property,metric,granularity} = filters;
  const overview = resource === 'overview';
  const scoped = categories.includes(resource);
  const active = scoped || overview;
  const members = publicProperties.filter(p => !scoped || p.category===resource);
  const metrics = Object.entries(definitions).filter(([id,m]) => (!scoped || m.category===resource) &&
    (!overview || highlights.includes(id))).map(([id,m])=>({id,...m}));
  const selected = new Set(metrics.filter(m=>!metric || m.id===metric).map(m=>m.id));
  const ids = members.filter(p=>!property || property===p.id).map(p=>p.id);
  if (!selected.size || !ids.length) return null;
  const dailyOnly = dailySources.includes(definitions[metric]?.source) || property?.startsWith('zone-');
  const grain = granularity !== 'auto' ? granularity : period==='24h' && !dailyOnly ? 'hour' : ['all','1y'].includes(period) ? 'month' : 'day';
  const start = windowStart(period,now);
  const granularities = ['auto',...(ranges[period]<=7*day ? ['hour'] : []),...(ranges[period]<=90*day ? ['day'] : []),'month'];
  if (!granularities.includes(granularity)) return null;
  const collector = await db.prepare('SELECT source,property,success,state FROM obs_jobs').all();
  const health = [], incidents = [], rows = [];
  const limitations = [...notes];
  for (const p of properties.filter(p=>ids.includes(p.id))) for (const source of p.sources) {
    if (metric && definitions[metric].source !== source) continue;
    const job = collector.results.find(r=>r.source===source && r.property===p.id);
    health.push({source,property:p.id,lastSuccess:source==='music' ? now : job?.success ?? null,
      availability:source==='music' ? 'available' : freshness(job,now)});
  }
  if (['overview','incidents','infrastructure','network'].includes(resource)) {
    const {results} = await db.prepare(`SELECT * FROM obs_incidents WHERE (end IS NULL OR end>=?)
      AND (start<=? OR status='scheduled') ORDER BY end IS NULL DESC,updated DESC LIMIT 100`).bind(start,now).all();
    const events = results.filter(e => !property || e.property===property ||
      (e.source==='provider-status' && !['cloudflare','github'].includes(property)));
    for (const event of events) {
      const overlaps = results.filter(other => other.source !== event.source &&
        other.start < (event.end ?? now) && event.start < (other.end ?? now));
      incidents.push({...event,overlaps:overlaps.slice(0,20).map(other=>other.property+'/'+other.id)});
    }
  }
  let limited = false;
  if (active && ids.includes('music') && (!metric || definitions[metric].source==='music')) {
    try {
      const music = await musicRows(db,period,now,start);
      rows.push(...music.filter(r=>selected.has(r.metric)));
      if (!music.length) health.find(h=>h.source==='music').availability = 'insufficient_data';
    } catch {
      const entry = health.find(h=>h.source==='music');
      entry.availability='unavailable';
      entry.lastSuccess=null;
    }
  }
  const stored = ids.filter(id=>id!=='music');
  if (active && stored.length) {
    const series = await history(db,stored,selected,grain,start,now,health);
    limited = series.limited;
    rows.push(...series.rows.filter(r=>!overview || !Object.keys(r.dimensions).length));
  }
  rows.sort((a,b)=>a.start-b.start);
  if (rows.length>1800) {rows.splice(0,rows.length-1800); limited=true;}
  if (limited) limitations.push('Result truncated. Select a property or metric.');
  const available = health.filter(h=>h.lastSuccess!==null);
  const availability = !available.length ? 'unavailable' : available.every(h=>h.availability==='stale') ? 'stale'
    : active && !rows.length ? 'insufficient_data' : limited || health.some(h=>h.availability!=='available') ||
      rows.some(r=>r.availability!=='available') ? 'partial' : 'available';
  const earliest = stored.length && active ? await db.prepare(`SELECT MIN(start) FROM obs_buckets
    WHERE property IN (${stored.map(()=>'?').join(',')})${metric ? ' AND source=?' : ''}`)
    .bind(...stored,...(metric ? [definitions[metric].source] : [])).first('MIN(start)') : null;
  const uptime = [];
  if (resource==='network' || overview) {
    for (const id of stored) {
      const readings = rows.filter(r=>r.property===id && r.metric==='network_availability');
      const samples = readings.reduce((n,r)=>n+r.samples,0);
      if (!samples) continue;
      const ready = Math.round(readings.reduce((n,r)=>n+r.value*r.samples/100,0));
      uptime.push({property:id,samples,ready,percent:100*ready/samples,
        availability:samples<2 ? 'insufficient_data' : readings.at(-1).availability});
    }
  }
  const periods = Object.keys(ranges).filter(p => p==='all' || p===period ||
    (earliest!==null && (p==='24h' || (p==='7d' && earliest<floor(now,'day')) || earliest<=windowStart(p,now))));
  return { generatedAt:now, period, start,end:now, granularity:grain, granularities, periods, availability,
    properties:members, metrics, sources:sources.filter(s=>metrics.some(m=>m.source===s.id)),health,rows,uptime,incidents,limitations,
    ...(resource==='methodology' && {retention:{rawDays:7,hourDays:90,dayDays:731,month:'indefinite',incidents:'indefinite',
      trafficDays:'indefinite',music:'https://dottape.dev/open-analytics/'},timeZone:'UTC'}) };
}
