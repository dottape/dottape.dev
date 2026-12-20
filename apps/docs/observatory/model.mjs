import { eventMetrics, collectPublicEvents } from './analytics-engine.mjs';
import { definitions as stocks, collectAccounts, collectCatalog } from './stocks.mjs';
import { definitions as browser, collectRum } from './rum.mjs';
import { zoneMetrics, collectZone } from './zone.mjs';
import { collectReferrals } from './referrals.mjs';
import { definitions as network } from './network.mjs';
import { definitions as github, collectGithub, collectTraffic } from './github.mjs';
import { definitions as status, collectStatus } from './status.mjs';
import { definitions as cloudflare, collectHttp, collectWorkers } from './cloudflare.mjs';

/** @typedef {'exact'|'observed'|'sampled'|'estimated'|'derived'} Quality
 * @typedef {'available'|'partial'|'insufficient_data'|'stale'|'unavailable'} Availability
 * @typedef {{source:string,category:string,description:string,unit:string,kind:'counter'|'gauge'|'distribution'|'ratio'|'snapshot',aggregation:'last'|'sum'|'mean'|'weighted'|'max'|'p95',quality:Quality}} Definition
 * @typedef {{metric:string,start:number,end:number,value:number,dimensions?:Record<string,string>,quality?:Quality,completeness?:number}} Observation
 * @typedef {(args:{property:object,env:object,now:number,since:number,fetch:typeof fetch})=>Promise<{observations:Observation[],incidents?:object[],partial?:boolean}>} Collector
 */
const music = (unit, description) => ({ source:'music',category:'music',unit,description,kind:'counter',aggregation:'sum',quality:'exact' });
/** @type {Record<string, Definition>} */
export const definitions = {
  music_listens: music('plays','Eligible consented plays counted by Open Analytics Live.'),
  music_downloads: music('downloads','Eligible full deliveries counted by the serving node.'),
  web_referrals:{source:'referrals',category:'web',kind:'counter',unit:'requests',aggregation:'sum',quality:'observed',
    description:'Successful dottape.dev document requests from approved external domains, by closed UTC day. Headers may be absent or spoofed.'},
  ...eventMetrics, ...stocks, ...browser, ...zoneMetrics, ...network, ...cloudflare, ...github, ...status,
};
// Future package registries can register a Collector with a matching property
// and metric definition. Never infer installations from repository traffic.
/** @type {Record<string, Collector>} */
export const collectors = { events:collectPublicEvents, accounts:collectAccounts, catalog:collectCatalog, browser:collectRum, 'cloudflare-zone':collectZone, referrals:collectReferrals, github: collectGithub, 'github-traffic': collectTraffic, 'provider-status':collectStatus,
  'cloudflare-http':collectHttp, 'cloudflare-workers':collectWorkers };
