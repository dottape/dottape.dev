import { analyticsResponse } from './analytics.mjs';
import { community } from './community/index.mjs';
import { providerRelay } from './community/provider-return.mjs';
import { isProviderCallback } from './public.mjs';
import { summary } from './finance/sync.mjs';
import { metaEvent } from './meta-events.mjs';
import { observatory } from './observatory/api.mjs';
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

export function registerRoutes(app) {
  app.all('/auth/callback/:provider', async c => {
    const request = c.req.raw;
    if (!isProviderCallback(request, new URL(request.url))) return c.notFound();
    return await providerRelay(request, c.env) ?? new Response(null, {
      status: 400, headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' },
    });
  });
  // Hono otherwise decodes aliases such as /api/finance/%73ummary. Only
  // query values, never API route names, need percent encoding.
  app.use('/api/*', (c, next) => new URL(c.req.url).pathname.includes('%') ? c.notFound() : next());
  // Pass the original request to the existing validators. Rewriting Origin or
  // the URL here would weaken same-origin, consent and signed request checks.
  app.all('/api/analytics/events/v1', c => telemetry(c.req.raw, c.env));
  app.all('/api/analytics/v1/*', c => observatory(c.req.raw, c.env, c.executionCtx));
  app.all('/api/analytics/meta', c => metaEvent(c.req.raw, c.env));
  for (const route of ['play', 'delivery']) {
    app.all('/api/analytics/' + route, c => collect(c.req.raw, c.env));
  }
  app.all('/api/analytics/live', c => live(c.req.raw, c.env.REGISTRY));
  for (const route of ['weekly', 'metrics']) {
    app.all('/api/analytics/' + route, c => c.env.REGISTRY
      ? weekly(c.req.raw, c.env.REGISTRY) : analyticsResponse(c.req.raw, c.env.ANALYTICS_SNAPSHOT));
  }
  app.all('/api/registry/v1/catalog', c => catalog(c.req.raw, c.env.REGISTRY));
  app.all('/api/registry/v1/applications', c => applications(c.req.raw, c.env));
  app.all('/api/finance/summary', c => finance(c.req.raw, c.env));
  app.all('/api/community/*', c => {
    const request = c.req.raw;
    const url = new URL(request.url);
    // Only the site binding may use legacy account operations. A public API
    // thread never selects a user, including when a browser supplies cookies.
    const local = url.protocol === 'https:' && url.hostname === '127.0.0.1' && url.origin === c.env.COMMUNITY_ORIGIN;
    if (url.origin === 'https://dottape.dev' || local) return community(request, c.env);
    if (url.origin !== 'https://api.dottape.dev' || url.pathname !== '/api/community/thread' ||
        request.method !== 'GET') return c.notFound();
    return community(new Request(url), c.env);
  });
  return app;
}
