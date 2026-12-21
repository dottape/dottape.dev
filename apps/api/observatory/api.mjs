import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi';
import { communityReport } from './community.mjs';
import { firstEventCheck } from './scheduler.mjs';
import { ranges, report } from './report.mjs';
import { definitions } from './model.mjs';
import { byProperty, sources } from './properties.mjs';

const root = '/api/analytics/v1/';
const resources = ['overview','ecosystem','audience','acquisition','adoption','listening','bots','properties','sources','metrics','music','web','github','community','network','infrastructure','incidents','methodology'];
const query = z.strictObject({
  source:z.enum(sources.map(s=>s.id)).optional(),
  period:z.enum(Object.keys(ranges)).optional(),
  property:z.enum([...byProperty.keys()]).optional(),
  metric:z.enum(Object.keys(definitions)).optional(),
  granularity:z.enum(['auto','hour','day','month']).optional(),
  format:z.enum(['json','csv','openmetrics']).optional(),
});
const communityQuery = query.pick({format:true});
const snapshot = z.looseObject({
  generatedAt:z.int(), availability:z.string(), period:z.string(),
  metrics:z.array(z.looseObject({id:z.string()})),
  properties:z.array(z.looseObject({id:z.string()})),
  sources:z.array(z.looseObject({id:z.string()})),
  health:z.array(z.looseObject({
    source:z.string(), property:z.string(), availability:z.string(), lastSuccess:z.int().nullable(),
    checkStatus:z.enum(['succeeded','running','failed','pending','unavailable','stale'])
      .describe('Collector status, independent of publication eligibility.'),
    reportDay:z.iso.date().describe('Last successfully checked UTC reporting day.').optional(),
    firstCheckAt:z.int().describe('Earliest eligible read in Unix milliseconds.').optional(),
  })),
  sourceWindows:z.record(z.string(),z.object({start:z.int(),end:z.int(),granularity:z.string()}))
    .describe('Source-specific UTC reporting windows. Daily browser reports use complete days.').optional(),
  milestones:z.array(z.looseObject({id:z.string(),date:z.iso.date(),title:z.string(),path:z.string()}))
    .describe('Editorial context outside the measured series.').optional(),
  rows:z.array(z.looseObject({
    source:z.string(), metric:z.string(), property:z.string(), quality:z.string(), value:z.number(),
    start:z.int(), end:z.int(), completeness:z.number(), availability:z.string(),
  })),
}).openapi('AnalyticsSnapshot');

export const observatoryRoutes = resources.map(name=>createRoute({
  method:'get', path:root+name, tags:['Open Analytics'], operationId:name,
  request:{query:name==='community' ? communityQuery : query},
  responses:{
    200:{description:'Public aggregate snapshot',content:{
      'application/json':{schema:snapshot},
      'text/csv':{schema:z.string()},'application/openmetrics-text':{schema:z.string()},
    }},
    304:{description:'Unchanged'},400:{description:'Invalid filter combination'},
    429:{description:'Read budget exceeded'},503:{description:'Storage unavailable'},
  },
}));

// Keep the stats portal document scoped to its own read-only reports.
let document;
function analyticsDocument() {
  if (!document) {
    const app = new OpenAPIHono();
    for (const route of observatoryRoutes) app.openAPIRegistry.registerPath(route);
    document = app.getOpenAPI31Document({
      openapi:'3.1.0',info:{title:'DotTape Open Analytics',version:'1.3.0',
        description:'Read-only UTC aggregates. Times are Unix milliseconds. Coverage is a fraction. Missing readings are not zero.'},
      servers:[{url:'https://stats.dottape.dev'}],
    });
  }
  return document;
}

const mime = { json:'application/json',csv:'text/csv',openmetrics:'application/openmetrics-text; version=1.0.0' };
const base = { 'Access-Control-Allow-Origin':'*','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex' };

function csv(data,resource) {
  const values = ['properties','sources','metrics','incidents'].includes(resource) ? data[resource]
    : resource==='methodology' ? data.metrics : data.rows;
  const quote = value => {
    const s = typeof value==='object' && value!==null ? JSON.stringify(value) : String(value ?? '');
    return '"' + (/^\s*[=+@-]/.test(s) ? "'" : '') + s.replaceAll('"','""') + '"';
  };
  const names = ['generatedAt','period',...Object.keys(values[0] ?? {property:'',metric:'',value:'',availability:''})];
  return [names.join(','),...values.map(row=>names.map(name=>quote(name in row ? row[name] : data[name])).join(','))].join('\r\n')+'\r\n';
}

function exposition(data) {
  const lines = ['# TYPE dottape_source_available gauge'];
  for (const h of data.health) lines.push(`dottape_source_available{source="${h.source}",property="${h.property}"} ${Number(h.availability==='available')}`);
  const latest = new Map(), types = new Set();
  for (const row of data.rows) if (!Object.keys(row.dimensions).length) latest.set(row.metric+'/'+row.property,row);
  for (const row of latest.values()) {
    const name = 'dottape_obs_'+row.metric;
    if (!types.has(name)) { lines.push('# TYPE '+name+' gauge'); types.add(name); }
    lines.push(`${name}{property="${row.property}",source="${row.source}"} ${row.value}`);
  }
  return lines.join('\n')+'\n# EOF\n';
}

export async function observatory(request,env,ctx,now = Date.now()) {
  const url = new URL(request.url), resource = url.pathname.slice(root.length);
  const fail = (status,headers={}) => new Response(null,{status,headers:{...base,'Cache-Control':'no-store',...headers}});
  if (!['GET','HEAD'].includes(request.method)) return fail(405,{Allow:'GET, HEAD'});
  if (!resources.includes(resource) && resource!=='openapi.json') return fail(404);
  const params = url.searchParams;
  if (url.search.length>256 || (resource==='openapi.json' && params.size)) return fail(400);
  const input = Object.fromEntries(params);
  if (Object.keys(input).length!==params.size) return fail(400);
  const parsed = (resource==='community' ? communityQuery : query).safeParse(input);
  if (!parsed.success) return fail(400);
  const options = {period:'24h',granularity:'auto',format:'json',...parsed.data};
  const conditional = response => {
    // The CDN weakens validators when compressing a response. GET and HEAD
    // use weak comparison, including comma-separated client validators.
    const headers = new Headers(response.headers);
    headers.set('Cache-Control','no-cache, must-revalidate');
    const current = headers.get('ETag')?.replace(/^W\//,'');
    const validators = request.headers.get('If-None-Match')?.split(',') ?? [];
    const matches = validators.some(tag=>tag.trim()==='*' || tag.trim().replace(/^W\//,'')===current);
    if (matches) return new Response(null,{status:304,headers});
    return new Response(request.method==='HEAD' ? null : response.body,{headers});
  };
  try {
    const cache = globalThis.caches?.default;
    if (options.format==='json') params.delete('format');
    if (options.period==='24h') params.delete('period');
    if (options.granularity==='auto') params.delete('granularity');
    params.sort();
    const cacheKey = new Request(url.href);
    const cached = await cache?.match(cacheKey);
    if (cached) return conditional(cached);
    if (env.OBS_LIMIT && !(await env.OBS_LIMIT.limit({key:resource})).success) return fail(429,{'Retry-After':'60'});
    const data = resource==='openapi.json' ? analyticsDocument() :
      resource==='community' ? await communityReport(now,['https://dottape.dev','https://api.dottape.dev'].includes(url.origin),env.COMMUNITY_STATS) : await report(env.REGISTRY,resource,options,now,firstEventCheck(env));
    if (!data) return fail(400);
    const {format} = options;
    const body = format==='csv' ? csv(data,resource) : format==='openmetrics' ? exposition(data) : JSON.stringify(data);
    const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body));
    const etag = '"' + Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('') + '"';
    const response = new Response(body,{headers:{...base,'Content-Type':mime[format]+'; charset=utf-8',
      'Cache-Control':'public, max-age=60, s-maxage=60',ETag:etag}});
    if (cache && ctx?.waitUntil) ctx.waitUntil(cache.put(cacheKey,response.clone()).catch(()=>{}));
    return conditional(response);
  } catch { return fail(503,{'Retry-After':'60'}); }
}
