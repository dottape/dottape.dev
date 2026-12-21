import { provenance } from './provenance.mjs';

// Fixed keys only. Never copy a board title, author, message or provider error to an export.
const boards = ['rfc','ideas','support','showcase','developers','unstream','dottape'];
const statuses = ['open','review','planned','progress','done','closed'];
const counts = ['posts','comments','votes','downvotes'];
const property = 'community', source = 'openheard';
const endpoint = 'https://community.dottape.dev/api/dottape/analytics';

function count(n) {
  if (!Number.isSafeInteger(n) || n < 0) throw new Error('Invalid aggregate');
  return n;
}

async function read(now, service) {
  const send = service ? service.fetch.bind(service) : fetch;
  const response = await send(endpoint,{credentials:'omit',redirect:'manual',signal:AbortSignal.timeout(3500)});
  if (!response.ok || response.redirected || Number(response.headers.get('Content-Length')) > 4096) {
    await response.body?.cancel();
    throw new Error('Unavailable');
  }
  const data = await response.json();
  const stamp = Date.parse(data.asOf);
  if (!Number.isFinite(stamp) || stamp > now + 60_000 || stamp < now - 900_000) throw new Error('Stale');
  const rows = [];
  function add(key, value) {
    rows.push({property,source,metric:'community_'+key,value:count(value),dimensions:{},unit:'count',
      quality:'exact',start:stamp,end:stamp,collectedAt:stamp,publishedAt:stamp,availability:'available',completeness:1});
  }
  for (const key of counts) {
    add(key,data[key]);
    add('rfc_'+key,data.rfc[key]);
    if (data.rfc[key] > data[key]) throw new Error('Invalid RFC subset');
  }
  add('changelog',data.changelog);
  for (const [group,keys] of [['boards',boards],['statuses',statuses]]) {
    let total = 0;
    for (const key of keys) {
      // Legacy writers reported five or six boards. Omit unreported gauges.
      if (group === 'boards' && (key === 'unstream' || key === 'dottape') && !Object.hasOwn(data.boards,key)) continue;
      add(group+'_'+key,data[group][key]);
      total += data[group][key];
    }
    if (total !== data.posts) throw new Error('Incomplete breakdown');
  }
  if (data.rfc.posts !== data.boards.rfc) throw new Error('Inconsistent RFC count');
  if (Number.isSafeInteger(data.withReplies) && data.withReplies>=10 && data.posts-data.withReplies>=10) {
    add('with_replies',data.withReplies);
    add('unanswered',data.posts-data.withReplies);
  }
  const {minimum,checkedAt}=data.membership ?? {};
  const validDay=Number.isSafeInteger(checkedAt) && checkedAt<=stamp &&
    Math.floor(checkedAt/86400000)===Math.floor(stamp/86400000);
  if (validDay && Number.isSafeInteger(minimum) && minimum>=10 && minimum%10===0) {
    add('members',minimum);
    Object.assign(rows.at(-1),{quality:'estimated',unit:'members',start:checkedAt,end:checkedAt,
      collectedAt:checkedAt,publishedAt:stamp});
  }
  return {stamp,rows,membershipCheckedAt:validDay ? checkedAt : null};
}

export async function communityReport(now, live, service) {
  // Preview and local builds never contact production. An outage is distinct from observed zero.
  const snapshot = live ? await read(now, service).catch(()=>null) : null;
  const availability = snapshot ? 'available' : 'unavailable';
  const rows = snapshot?.rows ?? [];
  const health = [{property,source,availability,lastSuccess:snapshot?.stamp ?? null,
    checkStatus:snapshot ? 'succeeded' : live ? 'failed' : 'unavailable'}];
  const metrics = rows.map(row=>{
    const displayName = row.metric.slice('community_'.length).replaceAll('_',' ').replace('rfc','RFC');
    if (row.metric==='community_members') return {id:row.metric,source,displayName:'Community memberships',
      description:'Default workspace memberships, including administrators once. Daily lower bound rounded down to tens.',
      kind:'gauge',aggregation:'last',unit:row.unit,quality:row.quality};
    return {id:row.metric,source,displayName,description:'Current public '+displayName+' on Openheard. RFC figures overlap totals.',
      kind:'gauge',aggregation:'gauge',unit:row.unit,quality:row.quality};
  });
  return {
    membershipCheckedAt:snapshot?.membershipCheckedAt ?? null,
    generatedAt:now,period:'current',availability,rows,
    properties:[{id:property,name:'community.dottape.dev'}],
    health,...provenance(metrics,[{id:source,name:'Openheard',url:endpoint,interval:60}],health,rows),
  };
}
