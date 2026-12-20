// Server-only pre-publication reader. There is deliberately no public route
// and no automatic dataset discovery, provisioning, retries or backfill.
import { category } from '../../../analytics/telemetry.mjs';
import schema from '../../../analytics/telemetry-v1.json' with {type:'json'};
import { day } from './properties.mjs';

const tests = new Set(['testflight','internal_testing','closed_testing','open_testing']);
const channels = [...new Set(schema.anyOf.flatMap(branch=>branch.properties.distribution.enum))]
  .filter(name=>!tests.has(name));
const minimum = 10;
const limit = 512;

function count(value) {
  if (typeof value==='string' && /^[0-9]{1,16}$/.test(value)) value=Number(value);
  if (!Number.isSafeInteger(value) || value<0) throw new Error('Invalid event count');
  return value;
}

// One non-overlapping cut only. Never return margins against which a withheld
// cell can be recovered. Counts represent observations, not distinct people.
export async function collectEventEstimates({env,now,fetch}) {
  const {TELEMETRY_READ_DATASET:table,TELEMETRY_READ_TOKEN:token=env.OBS_CF_TOKEN,OBS_CF_ACCOUNT_ID:account,
    TELEMETRY_READ_FROM:first}=env;
  const since=Date.parse(first);
  if (env.TELEMETRY_ENV!=='production' || env.TELEMETRY_DEVELOPMENT || !env.TELEMETRY_PRODUCTION ||
      !token || !/^[a-f0-9]{32}$/i.test(account ?? '') || typeof table!=='string' ||
      !/^[a-zA-Z_][a-zA-Z0-9_]{0,62}$/.test(table) || !Number.isSafeInteger(now) ||
      !Number.isFinite(since) || new Date(since).toISOString().slice(0,10)!==first) {
    throw new Error('Inactive telemetry reader');
  }
  // Leave one full day for reporting. No reading before the approved date.
  const end=Math.floor(now/day)*day-day, start=end-day;
  if (start<since) return [];
  const sql=`SELECT blob1, blob2, blob3, blob4, double2, COUNT() AS samples, SUM(_sample_interval) AS estimate
FROM ${table}
WHERE timestamp >= toDateTime(${start/1000}) AND timestamp < toDateTime(${end/1000})
  AND index1 = blob2 AND double1 = 1 AND double2 IN (0,1)
  AND blob4 IN (${channels.map(name=>"'"+name+"'").join(',')})
GROUP BY blob1, blob2, blob3, blob4, double2
HAVING COUNT() >= ${minimum}
LIMIT ${limit} FORMAT JSON`;
  const response=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+'/analytics_engine/sql',{
    method:'POST',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(10000),
    headers:{Authorization:'Bearer '+token,'Content-Type':'text/plain'},body:sql,
  });
  if (!response.ok) throw new Error('Event aggregates unavailable');
  const {rows,data}=await response.json();
  if (!Array.isArray(data) || rows!==data.length || rows>=limit) throw new Error('Incomplete event aggregates');
  const seen=new Set();
  return data.map(row=>{
    const {blob1:event,blob2:product,blob3:platform,blob4:distribution}=row;
    const policy=count(row.double2);
    const envelope={schemaVersion:1,event,product,platform,distribution,
      ...(policy && {completionPolicyVersion:policy})};
    const samples=count(row.samples), estimate=count(row.estimate);
    const key=JSON.stringify(envelope);
    if (!category(envelope) || !channels.includes(distribution) || samples<minimum ||
        estimate<samples || seen.has(key)) throw new Error('Invalid event aggregate');
    seen.add(key);
    return {...envelope,start,end,estimate,quality:'estimated',publication:'internal'};
  });
}

const metric = (description,product='unstream')=>({
  source:'events', category:product==='unstream'?'listening':'adoption', product, description,
  quality:'estimated',kind:'counter',unit:'events',aggregation:'sum',
});
export const eventMetrics = {
  tape_completed:metric('All expected sides reached natural end with at least 90% distinct coverage on each. Policy 1.'),
  playback_started:metric('First confirmed rendered audio after insertion and consent. Resuming adds no start.'),
  side_a_completed:metric('Side A reached natural end with at least 90% coverage.'),
  side_b_completed:metric('Side B reached natural end with at least 90% coverage.'),
  jcard_opened:metric('Observed J-card opens.'),
  artwork_explored:metric('Observed artwork explorations.'),
  lyrics_opened:metric('Observed lyrics opens.'),
  credits_opened:metric('Observed credits opens.'),
  liner_notes_opened:metric('Observed liner note opens.'),
  tape_import_succeeded:metric('Successful imports reported by participating players.'),
  tape_export_succeeded:metric('Studio exports generated successfully. Repeated exports count separately.','studio'),
  tape_validation_succeeded:metric('Successful Playground validation results.','dottape'),
  example_tape_download_requested:metric('Activations of an example download link. Delivery is unknown.','dottape'),
};

// Never publish platform/channel cells, sums including hidden observations,
// identifiers, diagnostic events, failure complements or per-work statistics.
export async function collectPublicEvents(options) {
  const estimates=await collectEventEstimates(options);
  const totals=new Map();
  for (const {event,product,estimate,start,end} of estimates) {
    if (!Object.hasOwn(eventMetrics,event) || eventMetrics[event].product!==product) continue;
    const value=(totals.get(event)?.value ?? 0)+estimate;
    if (!Number.isSafeInteger(value)) throw new Error('Invalid event total');
    totals.set(event,{metric:event,value,start,end});
  }
  const observations=[...totals.values()].map(row=>({...row,value:Math.floor(row.value/10)*10}));
  return {observations,partial:true};
}
