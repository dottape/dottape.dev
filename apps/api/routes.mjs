import { analyticsResponse } from './analytics.mjs';
import { communityActions, threadRoute } from './community/routes.mjs';
import { eventBody, publicRoutes } from './public-contracts.mjs';
import { community } from './community/index.mjs';
import { providerRelay } from './community/provider-return.mjs';
import { isProviderCallback } from './public.mjs';
import { summary } from './finance/sync.mjs';
import { metaEvent } from './meta-events.mjs';
import { observatory, observatoryRoutes } from './observatory/api.mjs';
import { telemetry } from './observatory/telemetry.mjs';
import { applications } from './registry/applications.mjs';
import { catalog } from './registry/catalog.mjs';
import { collect, weekly } from './registry/counts.mjs';
import { live } from './registry/live.mjs';

async function finance(request, env) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  return new Response(request.method === 'HEAD' ? null : JSON.stringify(await summary(env)),
    { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}

async function callback(c) {
  const request = c.req.raw;
  if (!isProviderCallback(request, new URL(request.url))) return c.notFound();
  return await providerRelay(request, c.env) ?? new Response(null, {
    status: 400, headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' },
  });
}

function discussion(c) {
  const request = c.req.raw;
  const url = new URL(request.url);
  const local = url.protocol === 'https:' && url.hostname === '127.0.0.1' && url.origin === c.env.COMMUNITY_ORIGIN;
  if (url.origin === 'https://dottape.dev' || local) return community(request, c.env);
  if (url.origin !== 'https://api.dottape.dev' || url.pathname !== threadRoute.path ||
      request.method !== 'GET') return c.notFound();
  return community(new Request(url), c.env);
}

const reports = c => observatory(c.req.raw, c.env, c.executionCtx);
const counts = c => collect(c.req.raw, c.env);
const totals = c => c.env.REGISTRY
  ? weekly(c.req.raw, c.env.REGISTRY) : analyticsResponse(c.req.raw, c.env.ANALYTICS_SNAPSHOT);
const handlers = {
  '/api/analytics/events/v1': c => telemetry(c.req.raw, c.env, eventBody),
  '/api/analytics/play': counts,
  '/api/analytics/delivery': counts,
  '/api/analytics/live': c => live(c.req.raw, c.env.REGISTRY),
  '/api/analytics/weekly': totals,
  '/api/analytics/metrics': totals,
  '/api/registry/v1/catalog': c => catalog(c.req.raw, c.env.REGISTRY),
  '/api/finance/summary': c => finance(c.req.raw, c.env),
};

function registerPublic(app, route, handler) {
  if (route.request?.body) {
    // These handlers check consent, origin and the streamed byte limit before
    // parsing with the same Zod schema. Hono's JSON parser would read it first.
    app.openAPIRegistry.registerPath(route);
    app.openapi({ ...route, request: undefined, hide: true }, handler);
  } else {
    // Standalone handlers use the same schemas and own the existing HTTP
    // error envelopes, CORS headers and per-host validation order.
    app.openapi(route, handler, (result, c) => {
      if (!result.success) return handler(c);
    });
  }
}

export function registerRoutes(app) {
  // Hono otherwise decodes aliases such as /api/finance/%73ummary.
  app.use('/api/*', (c, next) => new URL(c.req.url).pathname.includes('%') ? c.notFound() : next());
  for (const route of publicRoutes) registerPublic(app, route, handlers[route.path]);
  for (const route of observatoryRoutes) registerPublic(app, route, reports);
  registerPublic(app, threadRoute, discussion);

  // Hidden operations still use OpenAPIHono. Their host checks and bounded
  // JSON, form and provider parsers run inside the original handlers.
  const hidden = (method, path, handler) => app.openapi({ method, path, hide: true }, handler);
  hidden('get', '/auth/callback/google', callback);
  hidden('post', '/auth/callback/apple', callback);
  hidden('get', '/api/analytics/v1/openapi.json', reports);
  for (const [method, actions] of Object.entries(communityActions)) {
    for (const action of actions) hidden(method, '/api/community/' + action, discussion);
  }
  const intake = c => applications(c.req.raw, c.env);
  const meta = c => metaEvent(c.req.raw, c.env);
  hidden('get', '/api/registry/v1/applications', intake);
  hidden('post', '/api/registry/v1/applications', intake);
  hidden('post', '/api/analytics/meta', meta);

  // Unsupported verbs and unknown resources have endpoint-specific 4xx
  // responses. Keep them out of the list of supported operations.
  for (const [path, handler] of Object.entries(handlers)) app.all(path, handler);
  app.all('/api/analytics/v1/*', reports);
  app.all('/api/registry/v1/applications', intake);
  app.all('/api/analytics/meta', meta);
  app.all('/api/community/*', discussion);
  return app;
}
