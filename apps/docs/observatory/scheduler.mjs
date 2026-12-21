import { hasApp } from './github.mjs';
import { collectors, definitions } from './model.mjs';
import { properties, minute, intervals, hour, day } from './properties.mjs';
import { networkResults } from './network.mjs';
import { rollup, statements } from './buckets.mjs';

const origins = new Set(['https://api.github.com','https://api.cloudflare.com','https://www.githubstatus.com','https://www.cloudflarestatus.com']);
const tick = 5 * minute;

// Each provider gets a small independent budget and cannot supply redirect targets.
export function boundedFetch(transport) {
  let remaining = 12;
  return async (url, init) => {
    const target = new URL(url);
    if (!origins.has(target.origin) || target.username || target.password || --remaining < 0) throw new Error('Rejected request');
    const response = await transport(url,{...init,redirect:'manual',credentials:'omit',signal:AbortSignal.timeout(10000)});
    if (!response.ok || response.redirected || Number(response.headers.get('Content-Length')) > 5_000_000) {
      await response.body?.cancel();
      const error = new Error('Provider unavailable');
      error.status = response.status;
      error.retry = Math.min(86400,Math.max(0,Number(response.headers.get('Retry-After')) || 0));
      throw error;
    }
    return response;
  };
}

export function firstEventCheck(env) {
  const start = Date.parse(env.TELEMETRY_READ_FROM);
  return enabled('events',null,env) && !env.TELEMETRY_DEVELOPMENT && Number.isFinite(start) &&
    new Date(start).toISOString().slice(0,10)===env.TELEMETRY_READ_FROM ? start+2*day : null;
}

function enabled(source, p, env) {
  if (source === 'events') return env.TELEMETRY_ENV==='production' && env.TELEMETRY_PRODUCTION &&
    env.TELEMETRY_READ_DATASET && (env.TELEMETRY_READ_TOKEN || env.OBS_CF_TOKEN) && env.OBS_CF_ACCOUNT_ID;
  if (source === 'accounts') return env.OBS_ACCOUNTS === 'enabled' && env.DB;
  if (source === 'browser') return env.OBS_CF_TOKEN && env.OBS_CF_ACCOUNT_ID &&
    (p.id === 'player' ? env.OBS_RUM_UNSTREAM : env.OBS_RUM_DOTTAPE);
  if (source === 'cloudflare-http' || source === 'cloudflare-zone') return env.OBS_CF_TOKEN && env[p.zoneKey];
  if (source === 'cloudflare-workers') return env.OBS_CF_TOKEN && env.OBS_CF_ACCOUNT_ID;
  if (source === 'github-traffic') return hasApp(env) || env.OBS_GITHUB_TOKEN;
  return true;
}

export async function execute(env, source, property, now, run, transport = fetch) {
  const db = env.REGISTRY, id = property.id;
  const interval = intervals[source]*1000;
  const job = await db.prepare(`INSERT INTO obs_jobs(source,property,attempted,due,state) VALUES(?,?,?,?,'running')
    ON CONFLICT(source,property) DO UPDATE SET attempted=excluded.attempted,due=excluded.due,state='running'
    WHERE obs_jobs.due<=excluded.attempted RETURNING success,failures`).bind(source,id,now,now+120000).first();
  if (!job) return;
  try {
    const since = job.success && source.startsWith('cloudflare-') ? Math.floor(job.success/interval)*interval-interval : job.success ?? 0;
    const result = await run({property,env,now,fetch:boundedFetch(transport),since});
    const writes = statements(db,source,id,result,definitions,now,Number(env.OBS_THRESHOLD));
    const state = !writes.length ? 'insufficient_data' : result.partial ? 'partial' : 'available';
    writes.push(db.prepare('UPDATE obs_jobs SET success=?,due=?,failures=0,state=? WHERE source=? AND property=? AND attempted=?')
      .bind(now,Math.floor(now/tick)*tick+interval,state,source,id,now));
    await db.batch(writes);
  } catch (error) {
    const delay = Math.min(6*hour,tick * 2**Math.min(job.failures,7)) + Math.floor(Math.random()*minute);
    const limited = error?.status === 429 || error?.status === 403;
    await db.prepare('UPDATE obs_jobs SET failures=failures+1,due=?,state=? WHERE source=? AND property=? AND attempted=?')
      .bind(now+Math.max(delay,limited ? (error.retry || 3600)*1000 : 0),limited ? 'limited' : 'failed',source,id,now).run();
  }
}

export async function dispatch(env, checks, now, transport = fetch) {
  const db = env.REGISTRY;
  if (!db) return;
  const observations = networkResults(checks ?? [],now);
  const slot = Math.floor(now/tick);
  const {results} = await db.prepare('SELECT source,property,due FROM obs_jobs').all();
  const due = new Map(results.map(r => [r.source+'/'+r.property,r.due]));
  const jobs = [];
  // One anonymous repository per tick. The authenticated installation has
  // a separate API budget. Bound its fan-out to three pairs of jobs.
  const githubBudget = hasApp(env) || env.OBS_GITHUB_TOKEN ? 6 : 1;
  // Three ticks cover nine hosts, seven Workers and two occasional zone reports.
  const cloudflareBudget = 6;
  const browserJobs = [];
  let github = 0, anonymous = 0, cf = 0;
  for (const property of properties) for (const source of property.sources) {
    const next = due.get(source+'/'+property.id);
    if (!enabled(source,property,env) || next > now) continue;
    if (source==='events' && now<firstEventCheck(env)) continue;
    if (source.startsWith('github')) {
      if (github >= githubBudget || (property.publicOnly && anonymous++ >= 1)) continue;
      github++;
    }
    if (source==='browser') {
      if (browserJobs.length<7) browserJobs.push(()=>execute(env,source,property,now,collectors[source],transport));
      continue;
    }
    if (source.startsWith('cloudflare-') && cf++ >= cloudflareBudget) continue;
    // A monitor gap never becomes an outage observation.
    const run = source === 'network' && observations.has(property.id)
      ? async () => observations.get(property.id) : collectors[source];
    if (run) jobs.push(execute(env,source,property,now,run,transport));
  }
  const done = await Promise.allSettled(jobs);
  // Keep the seven daily scopes on the same UTC date during bootstrap.
  // Each host keeps its own lease, success timestamp and retry budget.
  for (let i=0;i<browserJobs.length;i+=2) {
    done.push(...await Promise.allSettled(browserJobs.slice(i,i+2).map(run=>run())));
  }
  if (slot % 3 === 0 || slot % 12 === 1) await rollup(db, definitions, now);
  if (done.some(result => result.status === 'rejected')) throw new Error('Observatory storage unavailable');
}
