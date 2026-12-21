import { label, publicReferrers } from './privacy.mjs';
import { day } from './properties.mjs';

const counter = (unit, description) => ({
  source:'browser', category:'audience', quality:'sampled', kind:'counter', aggregation:'sum', unit, description,
});
const vital = (unit, name) => ({
  source:'browser', category:'audience', quality:'sampled', kind:'gauge', aggregation:'last', unit,
  description:'Latest daily p75 for '+name+' from Cloudflare Web Analytics on approved public paths.',
});
export const definitions = {
  browser_visits: counter('visits','Cloudflare browser entries from another site or a direct link on approved public paths. A visit can include multiple views.'),
  browser_page_views: counter('views','Page views reported by Cloudflare Web Analytics on approved public paths. Browser coverage is partial.'),
  browser_lcp_p75: vital('ms','Largest Contentful Paint'),
  browser_inp_p75: vital('ms','Interaction to Next Paint'),
  browser_cls_p75: vital('score','Cumulative Layout Shift'),
};

const hosts = new Set(['dottape.dev','stats.dottape.dev','registry.dottape.dev','network.dottape.dev',
  'studio.dottape.dev','community.dottape.dev','unstream.app']);
const homes = ['/','/it/','/fr/','/es/'];
const docs = homes.flatMap(home => ['','manifesto/','principles/','governance/','spec/','spec/v0.1/',
  'spec/v0.2/','open-analytics/','roadmap/'].map(path => home+path));

const visitFields = {page:'requestPath',referrer:'refererHost'};
const fields = {device:'deviceType',browser:'userAgentBrowser',os:'userAgentOS',country:'countryName'};
const allowedHosts = publicReferrers.flatMap(host=>[host,'www.'+host]);
const limit = 256;
const categories = {
  device:{desktop:'desktop',mobile:'mobile',tablet:'tablet',other:'other'},
  browser:{chrome:'chrome',safari:'safari',firefox:'firefox',edge:'edge','microsoft edge':'edge',opera:'opera',other:'other'},
  os:{android:'android',ios:'ios',macos:'macos','mac os x':'macos',windows:'windows',linux:'linux',other:'other'},
};

function category(key, raw, paths) {
  if (typeof raw !== 'string') return null;
  if (key==='page') return paths.includes(raw) ? label(key,raw) : null;
  if (key==='referrer') return allowedHosts.includes(raw) ? label(key,raw) : null;
  if (key==='country') return /^[A-Z]{2}$/.test(raw) ? raw : null;
  const name = raw.toLowerCase();
  return Object.hasOwn(categories[key],name) ? categories[key][name] : null;
}

// A published total makes even one hidden residual recoverable. Omit the
// entire family when a label is unknown or adaptive estimates disagree.
function breakdown(key, rows, total, minimum, paths) {
  if (!Array.isArray(rows) || !rows.length || rows.length>=limit) return [];
  let sum = 0;
  const counts = new Map(), seen = new Set();
  const visits = Object.hasOwn(visitFields,key);
  for (const row of rows) {
    const raw = row?.dimensions?.[visits ? visitFields[key] : fields[key]], value = category(key,raw,paths);
    const count = visits ? row?.sum?.visits : row?.count;
    if (!value || seen.has(raw) || !Number.isSafeInteger(count)) return [];
    seen.add(raw);
    // A public page can have views but no entries.
    if (visits && count===0) continue;
    if (count<minimum) return [];
    counts.set(value,(counts.get(value) ?? 0)+count);
    sum += count;
  }
  return sum===total ? [...counts] : [];
}

// Select only approved paths and referring hosts, never complete URLs or user agents.
function query(paths, detailed) {
  const scope = 'filter:{date:$date,siteTag:$site,requestHost:$host,requestPath_in:'+JSON.stringify(paths);
  const criteria = scope+'}';
  const referrals = scope+',refererHost_in:'+JSON.stringify(allowedHosts)+'}';
  const filter = 'limit:2, '+criteria;
  const groups = detailed ? Object.entries(fields).map(([key,field]) =>
    `${key}:rumPageloadEventsAdaptiveGroups(limit:${limit}, ${criteria}) { count dimensions { ${field} } }`).join('\n') : '';
  const entries = detailed ? Object.entries(visitFields).map(([key,field]) =>
    `${key}:rumPageloadEventsAdaptiveGroups(limit:${limit}, ${key==='referrer' ? referrals : criteria}) { sum { visits } dimensions { ${field} } }`).join('\n') : '';
  return `query($account:string!, $site:string!, $host:string!, $date:Date!) {
    viewer { accounts(filter:{accountTag:$account}) {
      ${groups}
      ${entries}
      pages:rumPageloadEventsAdaptiveGroups(${filter}) { count sum { visits } }
      vitals:rumWebVitalsEventsAdaptiveGroups(${filter}) {
        count quantiles { largestContentfulPaintP75 interactionToNextPaintP75 cumulativeLayoutShiftP75 }
      }
    } }
  }`;
}

function single(rows) {
  if (!Array.isArray(rows) || rows.length > 1 ||
      (rows.length && (!Number.isSafeInteger(rows[0]?.count) || rows[0].count < 0))) {
    throw new Error('Invalid browser aggregate');
  }
  return rows[0];
}

export async function collectRum({property, env, now, fetch}) {
  const {host} = property;
  const site = host === 'unstream.app' ? env.OBS_RUM_UNSTREAM : env.OBS_RUM_DOTTAPE;
  const account = env.OBS_CF_ACCOUNT_ID, minimum = Math.max(10,Number(env.OBS_THRESHOLD ?? 10));
  if (!hosts.has(host) || !site || !account || !env.OBS_CF_TOKEN || !Number.isSafeInteger(minimum)) {
    throw new Error('Browser analytics configuration unavailable');
  }
  const end = Math.floor(now/day)*day, start = end-day;
  const variables = {account,site,host,date:new Date(start).toISOString().slice(0,10)};
  const paths = host==='dottape.dev' ? docs : homes;
  async function read(detailed) {
    const response = await fetch('https://api.cloudflare.com/client/v4/graphql',{
      method:'POST', headers:{Authorization:'Bearer '+env.OBS_CF_TOKEN,'Content-Type':'application/json'},
      body:JSON.stringify({query:query(paths,detailed),variables}),
    });
    if (!response.ok) throw new Error('Browser statistics unavailable');
    return response.json();
  }
  let result = await read(true);
  const fallback = Boolean(result?.errors?.length);
  if (fallback) result = await read(false);
  const accounts = result?.data?.viewer?.accounts;
  if (result?.errors?.length || !Array.isArray(accounts) || accounts.length!==1) {
    throw new Error('Browser statistics unavailable');
  }
  const pages = single(accounts[0]?.pages), vitals = single(accounts[0]?.vitals);
  const observations = [];
  function add(metric,value,dimensions={}) {
    observations.push({metric,start,end,value});
    if (fallback) return;
    for (const key of Object.keys(dimensions)) {
      for (const [name,count] of breakdown(key,accounts[0][key],value,minimum,paths)) {
        observations.push({metric,start,end,value:count,dimensions:{[key]:name}});
      }
    }
  }
  if (pages && pages.count >= minimum) {
    const visits = pages.sum?.visits;
    add('browser_page_views',pages.count,fields);
    if (Number.isSafeInteger(visits) && visits >= minimum && (visits===pages.count || pages.count-visits >= minimum)) {
      add('browser_visits',visits,visitFields);
    }
  }
  // The provider exposes an event count for the group, not a population per vital.
  if (vitals && vitals.count >= minimum) {
    for (const [metric,key,scale] of [
      ['browser_lcp_p75','largestContentfulPaintP75',1000],
      ['browser_inp_p75','interactionToNextPaintP75',1000],
      ['browser_cls_p75','cumulativeLayoutShiftP75',1],
    ]) {
      const value = vitals.quantiles?.[key];
      if (Number.isFinite(value) && value>=0) add(metric,value/scale);
    }
  }
  const partial = fallback || observations.filter(row=>!row.dimensions).length < Object.keys(definitions).length;
  return {observations,partial};
}
