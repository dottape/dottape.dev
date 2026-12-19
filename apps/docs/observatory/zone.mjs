import { day } from './properties.mjs';

const common = {source:'cloudflare-zone', category:'web', quality:'estimated'};
export const zoneMetrics = {
  zone_unique_visitors:{...common,kind:'snapshot',unit:'IP addresses',aggregation:'last',
    description:'Unique IPs per completed UTC day across a whole zone including subdomains and bots. Latest day only, never add across days or zones.'},
  zone_page_views:{...common,kind:'counter',unit:'HTML responses',aggregation:'sum',
    description:'Successful HTML responses at the edge per closed UTC day across the zone, including subdomains and automation. No browser beacon is required.'},
};

const query = `query($zone: string!, $start: Date!, $end: Date!) {
  viewer { zones(filter:{zoneTag:$zone}) {
    days:httpRequests1dGroups(limit:14, filter:{date_geq:$start,date_lt:$end}, orderBy:[date_ASC]){
      dimensions { date } uniq { uniques } sum { pageViews }
    }
  } }
}`;
const date = ms => new Date(ms).toISOString().slice(0,10);

export async function collectZone({property, env, now, fetch}) {
  const end = Math.floor(now/day)*day, start = end - 14*day;
  const response = await fetch('https://api.cloudflare.com/client/v4/graphql',{
    method:'POST', headers:{Authorization:'Bearer '+env.OBS_CF_TOKEN,'Content-Type':'application/json'},
    body:JSON.stringify({query,variables:{zone:env[property.zoneKey],start:date(start),end:date(end)}}),
  });
  const result = await response.json();
  const days = result?.data?.viewer?.zones?.[0]?.days;
  if (result.errors?.length || !Array.isArray(days) || days.length > 14) throw new Error('Zone statistics unavailable');
  const observations = [], seen = new Set();
  for (const row of days) {
    const stamp = row.dimensions?.date;
    const time = Date.parse(stamp);
    if (!Number.isFinite(time) || date(time)!==stamp || time < start || time >= end || seen.has(time))
      throw new Error('Invalid zone day');
    seen.add(time);
    for (const [metric,value] of [['zone_unique_visitors',row.uniq?.uniques],['zone_page_views',row.sum?.pageViews]]) {
      if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid zone observation');
      observations.push({metric,start:time,end:time+day,value});
    }
  }
  return {observations,partial:!seen.has(end-day)};
}
