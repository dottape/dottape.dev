import { registerAppContracts } from './app-contracts.mjs';
import { threadRoute } from './community/routes.mjs';

export const documentPath = '/openapi.json';

export function serveOpenAPI(app) {
  // Hono routes HEAD through GET. Only the public thread explicitly requires GET.
  for (const { type, route } of [...app.openAPIRegistry.definitions]) {
    if (type !== 'route' || route.method !== 'get' || route.path === threadRoute.path) continue;
    const responses = Object.fromEntries(Object.entries(route.responses)
      .map(([status, { description }]) => [status, { description }]));
    app.openAPIRegistry.registerPath({
      ...route, method: 'head', operationId: route.operationId + 'Head', responses,
    });
  }

  // The gateway serves these GET-only resources separately from the site's Hono handlers.
  registerAppContracts(app.openAPIRegistry);

  let document;
  app.openapi({ method: 'get', path: documentPath, hide: true }, c => {
    const url = new URL(c.req.url);
    if (url.origin !== 'https://api.dottape.dev' || url.pathname !== documentPath) return c.notFound();
    document ??= JSON.stringify(app.getOpenAPI31Document({
      openapi: '3.1.0',
      info: { title: 'DotTape public API', version: '1.0.0' },
      servers: [{ url: url.origin }],
    }));
    return new Response(document, { headers: {
      'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300',
      'Access-Control-Allow-Origin': '*', 'X-Content-Type-Options': 'nosniff',
    } });
  });
}
