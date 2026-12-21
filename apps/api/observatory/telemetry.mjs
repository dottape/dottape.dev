import { category, webProduct } from '../../../analytics/telemetry.mjs';
import { allowedEvent } from './event-channels.mjs';

const path = '/api/analytics/events/v1';
const maxBytes = 512;
const reply = (status, origin) => new Response(null,{status,headers:{
  ...(origin && {'Access-Control-Allow-Origin':origin, Vary:'Origin',
    'Access-Control-Allow-Methods':'POST', 'Access-Control-Allow-Headers':'Content-Type'}),
  'Cache-Control':'no-store','X-Robots-Tag':'noindex',...(status===405 && {Allow:'POST'}),
}});

async function read(request, eventBody) {
  const bytes = new Uint8Array(maxBytes);
  let length = 0;
  for await (const chunk of request.body) {
    if (length + chunk.length > maxBytes) return null;
    bytes.set(chunk,length);
    length += chunk.length;
  }
  const text = new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,length));
  const data = JSON.parse(text);
  // A flat envelope has exactly one colon per key. No permitted value contains a colon.
  const valid = eventBody ? eventBody.safeParse(data).success : category(data);
  if (!valid || text.split(':').length !== Object.keys(data).length + 1) return false;
  return data;
}

// Studio shares this handler without importing the API router or its OpenAPI bundle.
export async function telemetry(request, env, eventBody) {
  const dev = env.TELEMETRY_ENV === 'development';
  const dataset = dev ? env.TELEMETRY_DEVELOPMENT : env.TELEMETRY_PRODUCTION;
  const limit = env.TELEMETRY_LIMIT;
  const url = new URL(request.url);
  const api = url.origin === 'https://api.dottape.dev';
  if ((!dev && env.TELEMETRY_ENV !== 'production') || !dataset || !limit ||
      (dev ? env.TELEMETRY_PRODUCTION : env.TELEMETRY_DEVELOPMENT) ||
      (dev ? url.protocol !== 'http:' || !['localhost','127.0.0.1'].includes(url.hostname) : !api && !webProduct(url.origin)) ||
      request.url !== url.origin + path) return reply(404);
  const preflight = api && request.method === 'OPTIONS';
  if (request.method !== 'POST' && !preflight) return reply(405);
  const h = request.headers;
  const origin = h.get('Origin');
  const source = webProduct(origin);
  const site = api ? (source === 'unstream' ? 'cross-site' : 'same-site') : 'same-origin';
  if (['Cookie','Authorization','Proxy-Authorization','Referer'].some(key => h.has(key)) ||
      h.get('Sec-GPC') === '1' || h.get('DNT') === '1' ||
      (h.has('Origin') && (api ? !source : origin !== url.origin)) ||
      (h.has('Sec-Fetch-Site') && h.get('Sec-Fetch-Site') !== site)) return reply(403);
  if (preflight) {
    if (!source || h.get('Access-Control-Request-Method') !== 'POST' ||
        h.get('Access-Control-Request-Headers')?.toLowerCase() !== 'content-type') return reply(403);
    return reply(204,origin);
  }
  if (h.has('Content-Encoding') || !/^application\/json(?:;\s*charset=utf-8)?$/i.test(h.get('Content-Type'))) return reply(415);
  if (Number(h.get('Content-Length')) > maxBytes) return reply(413);
  try {
    if (!(await limit.limit({key:'admission'})).success) return reply(429);
    const data = await read(request, eventBody).catch(() => false);
    if (!data) return reply(data === null ? 413 : 400);
    const {event,product,platform,distribution,schemaVersion,completionPolicyVersion} = data;
    if (platform === 'web') {
      if (!origin || (!dev && source !== product)) return reply(403);
    } else if (h.has('Origin') || h.has('Sec-Fetch-Site') || (!dev && !api && url.origin !== 'https://dottape.dev') ||
               !allowedEvent(data,dev)) return reply(403);
    if (!(await limit.limit({key:product+'/'+event})).success) return reply(429);
    dataset.writeDataPoint({indexes:[product],blobs:[event,product,platform,distribution],
      doubles:[schemaVersion,completionPolicyVersion ?? 0]});
    return reply(204,api && origin);
  } catch { return reply(503); }
}
