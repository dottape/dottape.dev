import { metricName } from '../../docs/portals/observatory-labels.mjs';
import { properties } from './properties.mjs';

// Provider limits are distinct from the lifetime of a published aggregate.
// null indicates an unknown or inapplicable limit, never unlimited access.
const capabilities = {
  'cloudflare-zone':['httpRequests1dGroups','Zone analytics read',31539600,'Closed UTC days, rechecked every six hours'],
  'cloudflare-http':['httpRequestsAdaptiveGroups','Zone analytics read',2678400,'At least one closed 15-minute interval behind'],
  'cloudflare-workers':['workersInvocationsAdaptive','Account analytics read',7776000,'At least one closed 15-minute interval behind'],
  events:['Workers Analytics Engine','Account analytics read',null,'Opt-in only. One full day of delay after each UTC day. Offline activity and small groups omitted.'],
  browser:['rumPageloadEventsAdaptiveGroups, rumWebVitalsEventsAdaptiveGroups','Account analytics read and approved site tag',15897600,'Previous UTC day, approved paths and reporting browsers only'],
  accounts:['Identity stock','Source-side count only',null,'Daily check, rounded lower bounds'],
  catalog:['Public catalog','Public editions',null,'Daily check of ready editions'],
  network:['Registry probes','Public node checks',null,'Completed probes only'],
  github:['GitHub REST','Public repositories',null,'Six-hour snapshots, provider caches may lag'],
  'github-traffic':['GitHub Traffic','Repository administration read',1209600,'Previous complete days and rolling 14-day rankings'],
  'provider-status':['Statuspage','Public summaries',null,'Provider publication delay unknown'],
  music:['Open Analytics Live','Public aggregate',null,'Eligible demo plays and complete deliveries only'],
  referrals:['Document navigation','Approved referring domains',null,'Closed UTC days only'],
  openheard:['Openheard','Public board snapshot',null,'Current public records only'],
};
const dimensions = {
  browser_page_views:['device','browser','os','country'], browser_visits:['page','referrer'],
  bot_top_pages:['page'],
  http_requests:['bot','cache','country','route','status'], http_top_pages:['page'],
  worker_invocations:['outcome'], bot_categories:['category'], provider_component_status:['component'],
  web_referrals:['referrer'], github_referrer_views:['referrer'], github_path_views:['route'],
};
const distinct = new Set(['zone_unique_visitors','github_unique_visitors','github_unique_cloners']);
const domains = {browser:'audience',accounts:'identity',catalog:'creator',music:'adoption',
  openheard:'community',referrals:'acquisition',github:'ecosystem','github-traffic':'ecosystem'};
export function provenance(metrics, sources, health, rows) {
  const providers = sources.map(source => {
    const [dataset,permissions,retentionSeconds,reportingDelay] = capabilities[source.id];
    const supported = metrics.filter(m=>m.source===source.id);
    return {...source,dataset,permissions,retentionSeconds,reportingDelay,
      supportedMetrics:supported.map(m=>m.id), sampling:[...new Set(supported.map(m=>m.quality))],
      sync:health.filter(h=>h.source===source.id).map(({property,lastSuccess,availability})=>({property,lastSuccess,availability}))};
  });
  const catalog = metrics.map(m=>{
    const provider = providers.find(p=>p.id===m.source);
    const observed = rows.filter(r=>r.metric===m.id);
    const adaptive = ['cloudflare-http','cloudflare-workers','browser'].includes(m.source);
    const latest = observed.length ? Math.max(...observed.map(r=>r.collectedAt)) : null;
    return {...m,displayName:m.displayName ?? metricName(m.id,'en'),methodologyVersion:4,
      domain:m.source==='events' ? m.category : domains[m.source] ?? 'network', dimensions:dimensions[m.id] ?? [],
      products:m.product ? [m.product] : m.source==='openheard' ? ['community'] : properties.filter(p=>p.sources.includes(m.source) &&
        (m.id!=='bot_top_pages' || p.id==='docs') &&
        (m.id!=='http_embed_requests' || p.embedPath) && (m.id!=='http_top_pages' || !p.omitPaths)).map(p=>p.id),
      measure:distinct.has(m.id) ? 'distinct' : m.unit==='ms' ? 'duration' : m.kind,
      privacy:'public aggregate', publication:m.id==='community_members' ? 'minimum 10, rounded down to tens' : m.source==='events' ? 'minimum 10 contributing samples per cell, rounded down to tens, no breakdowns' : m.source==='accounts' ? 'minimum cohorts, rounded down to tens'
        : ['bot_categories','bot_top_pages','web_referrals','http_top_pages'].includes(m.id) ? 'minimum 10 per label'
        : m.source==='browser' ? 'minimum 10 observations' : dimensions[m.id] ? 'approved breakdowns only' : 'aggregate only',
      sampling:m.source==='events' ? 'weighted by _sample_interval' : adaptive ? 'adaptive' : m.quality,coverage:provider.reportingDelay,
      providerRetentionSeconds:provider.retentionSeconds,lastObservationInReport:latest,
      lastSourceSync:Math.max(0,...provider.sync.map(h=>h.lastSuccess ?? 0)) || null};
  });
  return {methodologyVersion:4,timeZone:'UTC',metrics:catalog,sources:providers};
}
