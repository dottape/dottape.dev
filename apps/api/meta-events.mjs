import { z } from '@hono/zod-openapi';
const origin = 'https://dottape.dev';
const endpoint = 'https://graph.facebook.com/v27.0/1465042739047922/events';
const paths = z.enum(['/ph/', '/it/ph/', '/fr/ph/', '/es/ph/']);
const events = z.enum(['PageView', 'StudioClick', 'ProductHuntClick']);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const event = z.strictObject({ path: paths, event: events, id: z.string().regex(uuid) });

function reply(status) {
  return new Response(null, { status, headers: {
    'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...(status === 405 && { Allow: 'POST' }),
  } });
}

// Bound streamed bodies even when Content-Length is absent.
async function readJson({ body, headers }, maxBytes) {
  if (!body || Number(headers.get('Content-Length')) > maxBytes) return null;
  const bytes = new Uint8Array(maxBytes);
  let length = 0;
  for await (const chunk of body) {
    if (length + chunk.length > bytes.length) return null;
    bytes.set(chunk, length);
    length += chunk.length;
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length)));
}

async function readEvent(request) {
  const data = await readJson(request, 512);
  const result = event.safeParse(data);
  return result.success ? result.data : null;
}

export async function metaEvent(request, env) {
  if (request.method !== 'POST') return reply(405);
  const headers = request.headers;
  if (headers.get('Sec-GPC') === '1' || headers.get('DNT') === '1') return reply(403);
  const consent = (headers.get('Cookie') ?? '').split(';').map(c => c.trim()).filter(c => c.startsWith('dottape.meta='));
  if (request.url !== origin + '/api/analytics/meta' || headers.get('Origin') !== origin ||
      headers.get('Sec-Fetch-Site') !== 'same-origin' || consent.length !== 1 || consent[0] !== 'dottape.meta=v1-yes') {
    return reply(403);
  }
  if (!/^application\/json(?:;\s*charset=utf-8)?$/i.test(headers.get('Content-Type'))) return reply(415);
  const ip = headers.get('CF-Connecting-IP');
  const agent = headers.get('User-Agent');
  if (!ip || !agent || agent.length > 1024) return reply(400);
  if (!env.META_CAPI_TOKEN || !env.META_LIMIT) return reply(503);

  const data = await readEvent(request).catch(() => null);
  if (!data) return reply(400);
  try {
    if (!(await env.META_LIMIT.limit({ key: ip })).success) return reply(429);
    const response = await fetch(endpoint, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000),
      headers: { Authorization: 'Bearer ' + env.META_CAPI_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: [{
        event_name: data.event, event_id: data.id, event_time: Math.floor(Date.now() / 1000),
        action_source: 'website', event_source_url: origin + data.path,
        user_data: { client_ip_address: ip, client_user_agent: agent },
      }] }),
    });
    return reply(response.ok && (await readJson(response, 4096))?.events_received === 1 ? 204 : 502);
  } catch {
    return reply(502);
  }
}
