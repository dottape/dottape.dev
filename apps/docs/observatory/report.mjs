import { channel } from './privacy.mjs';
import { provenance } from './provenance.mjs';
import { snapshot } from '../registry/live.mjs';
import { definitions } from './model.mjs';
import { day,hour,intervals,dailySources,byProperty,properties,publicProperties,sources,implementations } from './properties.mjs';
import { floor,next,aggregate,readBucket } from './buckets.mjs';

export const ranges = { '24h':day, '7d':7*day, '30d':30*day, '90d':90*day, '1y':365*day, all:Infinity };

const highlights = ['tape_completed','tape_export_succeeded','accounts_registered','catalog_public_tapes','browser_visits','music_listens','music_downloads','network_nodes','network_ready','network_availability',
  'http_requests','http_visits','zone_unique_visitors','github_stars','github_views','provider_status','provider_active_incidents','worker_errors'];
// Calendar annotations are editorial metadata, never observations.
const milestones = [
  {date:'2026-12-15',id:'prototype-core-0.2',path:'decisions/',title:'DotTape 0.2 core approved for prototypes'},
  {date:'2026-12-19',id:'observatory-v4',path:'open-analytics/',title:'First Accounts and browser checks in Open Analytics v4'},
];
const notes = ['HTTP requests include automation. Adaptive datasets can be sampled.',
  'Missing probes are excluded. Both nodes use Cloudflare.', 'Daily unique IP addresses cannot be added across days or zones.',
  'Incident overlap does not establish cause.'];
const categories = ['music','network','web','github','infrastructure','ecosystem','audience','bots','acquisition','adoption','listening'];
function inSection(resource,id,m) {
  if (resource==='adoption') return m.category==='adoption' || id==='http_top_pages' || id==='music_downloads';
  if (resource==='bots') return id.startsWith('bot_');
  if (resource==='acquisition') return ['web_referrals','github_referrer_views','browser_visits'].includes(id);
  return m.category===resource && !id.startsWith('bot_');
}

function freshness(job, now) {
  if (!job?.success) return 'unavailable';
  if (now-job.success > 3*intervals[job.source]*1000) return 'stale';
  if (job.state === 'insufficient_data') return job.state;
  return ['available','running'].includes(job.state) ? 'available' : 'partial';
}

function sourceHealth(source,property,job,now,firstCheckAt) {
  if (source==='music') return {source,property,lastSuccess:now,checkStatus:'succeeded',availability:'available'};
  const availability = freshness(job,now);
  const lastSuccess = job?.success ?? null;
  const entry = {source,property,lastSuccess,availability,checkStatus:'unavailable'};
  if (job?.state==='running') entry.checkStatus='running';
  else if (['failed','limited'].includes(job?.state)) entry.checkStatus='failed';
  else if (availability==='stale') entry.checkStatus='stale';
  else if (lastSuccess && ['available','insufficient_data','partial'].includes(job.state)) entry.checkStatus='succeeded';
  else if (!job && source==='events' && now<firstCheckAt) Object.assign(entry,{checkStatus:'pending',firstCheckAt});
  const delay = {browser:1,events:2,accounts:0}[source];
  if (lastSuccess && delay!==undefined) entry.reportDay=new Date(lastSuccess-delay*day).toISOString().slice(0,10);
  return entry;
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
  // Bind lists once per level to stay below D1’s 100-parameter limit.
  const origins = [...new Set([...selected].map(id=>definitions[id].source))];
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
      WHERE grain='${level}' AND source IN (SELECT value FROM json_each(?))
        AND property IN (SELECT value FROM json_each(?)) AND start>=? AND start<=?${pending}`;
  });
  const result = await db.prepare(query.join(' UNION ALL ')+' ORDER BY start DESC LIMIT 1501')
    .bind(...levels.flatMap(()=>[JSON.stringify(origins),JSON.stringify(ids),start,now])).all();
  const buckets = new Map(), rows = [];
  for (const cell of result.results.slice(0,1500)) {
    const time = floor(cell.start,grain);
    const key = [cell.property,cell.source,time].join('/');
    if (!buckets.has(key)) buckets.set(key,{...cell,time,batch:[]});
    const group = buckets.get(key);
    group.batch.push(...readBucket(cell,definitions).filter(r => selected.has(r.metric)));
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
        start:row.start,end:Math.min(now,row.end),collectedAt:row.collectedAt ?? collected,publishedAt:published,availability,completeness,samples});
    }
  }
  return {rows,limited:result.results.length>1500};
}

export async function report(db, resource, filters, now, firstCheckAt=null) {
  const {period,property,metric,granularity} = filters;
  const overview = resource === 'overview';
  const scoped = categories.includes(resource);
  const active = scoped || overview;

  const metrics = Object.entries(definitions).filter(([id,m]) => (!scoped || inSection(resource,id,m)) &&
    (!overview || highlights.includes(id))).map(([id,m])=>({id,...m}));
  const applicable = new Set(metrics.filter(m=>!filters.source || m.source===filters.source).map(m=>m.source));
  const eligible = new Set(properties.filter(p=>p.sources.some(s=>applicable.has(s))).map(p=>p.id));
  const members = publicProperties.filter(p=>eligible.has(p.id) &&
    (resource!=='adoption' || ['docs','music','opt-in'].includes(p.id)));
  const selected = new Set(metrics.filter(m=>applicable.has(m.source) &&
    (!property || byProperty.get(property)?.sources.includes(m.source)) && (!metric || m.id===metric)).map(m=>m.id));
  const ids = members.filter(p=>!property || property===p.id).map(p=>p.id);
  if (!selected.size || !ids.length || (metric==='bot_top_pages' && !ids.includes('docs'))) return null;
  const applicableSources = new Set([...selected].map(id=>definitions[id].source));
  const dailyOnly = [...applicableSources].every(s=>dailySources.includes(s));
  const grain = granularity !== 'auto' ? granularity : period==='24h' && !dailyOnly ? 'hour' : ['all','1y'].includes(period) ? 'month' : 'day';
  const stocks = applicableSources.has('accounts') || applicableSources.has('catalog');
  const closedDays = dailyOnly && !stocks && (period==='24h' || !applicableSources.has('github-traffic'));
  const end = closedDays ? floor(now,'day')-(applicableSources.size===1 && applicableSources.has('events') ? day : 0) : now;
  const start = closedDays && period!=='all' ? end-ranges[period] :
    dailyOnly && stocks && period==='24h' ? now-day : windowStart(period,now);
  const granularities = ['auto',...(!dailyOnly && ranges[period]<=7*day ? ['hour'] : []),...(ranges[period]<=90*day ? ['day'] : []),'month'];
  if (!granularities.includes(granularity)) return null;
  const collector = await db.prepare('SELECT source,property,success,state FROM obs_jobs').all();
  const health = [], incidents = [], rows = [];
  const limitations = [...notes];
  for (const p of properties.filter(p=>ids.includes(p.id))) for (const source of p.sources) {
    if (!applicableSources.has(source)) continue;
    const job = collector.results.find(r=>r.source===source && r.property===p.id);
    health.push(sourceHealth(source,p.id,job,now,firstCheckAt));
  }
  if (['overview','incidents','infrastructure','network'].includes(resource)) {
    const {results} = await db.prepare(`SELECT * FROM obs_incidents WHERE (end IS NULL OR end>=?)
      AND (start<=? OR status='scheduled') ORDER BY end IS NULL DESC,updated DESC LIMIT 100`).bind(start,now).all();
    const events = results.filter(e => !filters.source || e.source===filters.source).filter(e => !property || e.property===property ||
      (e.source==='provider-status' && !['cloudflare','github'].includes(property)));
    for (const event of events) {
      const overlaps = results.filter(other => other.source !== event.source &&
        other.start < (event.end ?? now) && event.start < (other.end ?? now));
      incidents.push({...event,overlaps:overlaps.slice(0,20).map(other=>other.property+'/'+other.id)});
    }
  }
  let limited = false;
  if (active && ids.includes('music') && applicableSources.has('music')) {
    try {
      const music = await musicRows(db,period,now,start);
      rows.push(...music.filter(r=>selected.has(r.metric)));
      if (!music.length) health.find(h=>h.source==='music').availability = 'insufficient_data';
    } catch {
      const entry = health.find(h=>h.source==='music');
      entry.availability='unavailable';
      entry.checkStatus='failed';
      entry.lastSuccess=null;
    }
  }
  const stored = ids.filter(id=>id!=='music');
  // Source windows stay stable when another provider enters the same report.
  const sourceWindows = {};
  const groups = new Map();
  for (const id of selected) {
    const {source} = definitions[id];
    const stock = ['accounts','catalog'].includes(source);
    const closed = ['browser','cloudflare-zone','referrals'].includes(source) ||
      (source==='github-traffic' && period==='24h');
    const until = source==='events' ? floor(now,'day')-day : closed ? floor(now,'day') : now;
    const rolling = stock && period==='24h';
    const from = (closed || source==='events') && period!=='all' ? until-ranges[period] : rolling ? now-day : start;
    const level = grain==='hour' && dailySources.includes(source) ? 'day' : grain;
    sourceWindows[source] = {start:from,end:until,granularity:level};
    const key = [from,until,level,rolling].join('/');
    if (!groups.has(key)) groups.set(key,{from,until,level,rolling,metrics:new Set()});
    groups.get(key).metrics.add(id);
  }
  if (active && stored.length) {
    const published = [];
    for (const {from,until,level,rolling,metrics} of groups.values()) {
      // Stocks are filed at UTC midnight even for an evening collection.
      const series = await history(db,stored,metrics,level,rolling ? floor(from,'day') : from,now,health);
      limited ||= series.limited;
      for (const row of series.rows) {
        if (rolling && (row.collectedAt<from || row.collectedAt>until)) continue;
        if (row.end>until || (overview && Object.keys(row.dimensions).length)) continue;
        if (resource==='acquisition' && !row.dimensions.referrer) continue;
        published.push(row);
      }
    }
    // Reuse already released document cells. Never infer actual file downloads
    // or browser activity from an HTTP request to the specification.
    rows.push(...(resource==='adoption' ? published.filter(r=>r.source==='events' ||
      /^\/(?:it\/|fr\/|es\/)?(?:spec\/(?:v0\.[12]\/)?|playground\/)$/.test(r.dimensions.page)) : published));
  }
  if (resource==='acquisition') {
    for (const row of rows) row.channel = channel(row.dimensions.referrer);
  }
  rows.sort((a,b)=>a.start-b.start);
  if (rows.length>1800) {rows.splice(0,rows.length-1800); limited=true;}
  if (limited) limitations.push('Result truncated. Select a property or metric.');
  const available = health.filter(h=>h.lastSuccess!==null);
  const availability = !available.length ? 'unavailable' : available.every(h=>h.availability==='stale') ? 'stale'
    : active && !rows.length ? 'insufficient_data' : limited || health.some(h=>h.availability!=='available') ||
      rows.some(r=>r.availability!=='available') ? 'partial' : 'available';
  const earliest = stored.length && active ? await db.prepare(`SELECT MIN(start) FROM obs_buckets
    WHERE property IN (SELECT value FROM json_each(?)) AND source IN (SELECT value FROM json_each(?))`)
    .bind(JSON.stringify(stored),JSON.stringify([...applicableSources])).first('MIN(start)') : null;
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
  return { generatedAt:now, period, start,end, sourceWindows, granularity:grain, granularities, periods, availability,
    properties:members, ...provenance(metrics,sources.filter(s=>metrics.some(m=>m.source===s.id)),health,rows),
    health,rows,uptime,incidents,limitations,
    ...(['overview','ecosystem'].includes(resource) && !property && !metric && !filters.source && {
      milestones:milestones.filter(m=>Date.parse(m.date)>=floor(start,'day') && Date.parse(m.date)<=now),
    }),
    ...(resource==='ecosystem' && !property && !metric && !filters.source && {implementations}),
    ...(resource==='methodology' && {retention:{rawDays:7,hourDays:90,dayDays:731,month:'indefinite',incidents:'indefinite',
      trafficDays:'indefinite',music:'https://dottape.dev/open-analytics/'},timeZone:'UTC'}) };
}
