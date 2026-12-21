import { nodes } from '../../docs/registry/pins.mjs';
import { minute } from './properties.mjs';

const measure = (unit,description,aggregation='last',kind='gauge',quality='observed') =>
  ({ source:'network', category:'network', unit, description, aggregation, kind, quality });
export const definitions = {
  network_nodes: measure('nodes','Registered logical nodes with a current domain authorization.'),
  network_ready: measure('nodes','Nodes passing the live, readiness and metrics checks.'),
  network_degraded: measure('nodes','Live nodes failing readiness or metrics checks.'),
  network_unreachable: measure('nodes','Nodes failing the liveness check.'),
  network_availability: measure('%','Ready observations divided by completed observations. Missing checks are excluded.','mean','ratio','derived'),
  network_latency: measure('ms','Mean elapsed time of the health sequence, including failures.','mean'),
  network_latency_p95: measure('ms','Upper bound of the 95th percentile of observed health durations, using fixed bins.','p95','distribution','estimated'),
  network_replicas: measure('replicas','Ready replicas with a valid range and a recent matching digest.'),
  network_tapes: measure('archives','Distinct public archives verified on at least one node.'),
  network_replicated: measure('archives','Distinct public archives verified on two or more nodes.'),
  network_factor: measure('replicas/archive','Verified replicas divided by available archives.','last','ratio','derived'),
  network_failures: measure('checks','Failed range or digest checks on ready nodes.','sum','counter'),
  network_verified_at: measure('UTC ms','Most recent successful full archive check.','max'),
};

export const bins = [1,5,10,20,40,60,80,100,150,200,250,300,400,500,750,1000,1500,2000,3000,5000,10000,15000,30000,60000,120000];
export function networkResults(checks, now) {
  const valid = checks.filter(Boolean), counts = new Map(), result = new Map();
  const start = Math.floor(now / (5*minute)) * 5*minute;
  const row = (metric,value) => ({metric:'network_' + metric,value,start,end:start + 5*minute});
  const total = [row('nodes',valid.length)];
  if (valid.length) for (const state of ['ready','degraded','unreachable']) {
    total.push(row(state,valid.filter(c => c.state === state).length));
  }
  for (const {id,state,latency,verified,failures} of valid) {
    const observations = [row('availability',state === 'ready' ? 100 : 0),row('latency',latency),row('replicas',verified.length)];
    const bound = bins.find(bin => bin >= latency);
    if (bound) observations.push(row('latency_p95',bound));
    if (state === 'ready') observations.push(row('failures',failures));
    if (verified.length) observations.push(row('verified_at', Math.max(...verified.map(v => v.checked))));
    for (const {archive} of verified) counts.set(archive,(counts.get(archive) ?? 0)+1);
    result.set(id,{observations});
  }
  if (valid.length) {
    const replicas = [...counts.values()].reduce((a,b) => a+b,0);
    total.push(row('tapes',counts.size),row('replicated',[...counts.values()].filter(n => n > 1).length),row('replicas',replicas));
    if (counts.size) total.push(row('factor',replicas / counts.size));
  }
  result.set('network',{observations:total,partial:valid.length !== nodes.length});
  return result;
}
