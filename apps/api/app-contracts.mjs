import { createRoute, z } from '@hono/zod-openapi';
import { publicRoutes } from './public-contracts.mjs';

const profile = z.object({ subject: z.string(), alias: z.string().optional() });
const app = z.object({
  id: z.string(), name: z.string(), stage: z.enum(['sandbox', 'production']), clientId: z.string(),
});
const catalog = publicRoutes.find(route => route.operationId === 'getCatalog').responses[200].content['application/json'].schema;
const json = schema => ({ 'application/json': { schema } });

export function registerAppContracts(registry) {
  registry.registerComponent('securitySchemes', 'AccountOAuth', {
    type: 'oauth2', flows: { authorizationCode: {
      authorizationUrl: 'https://auth.dottape.dev/oauth/authorize',
      tokenUrl: 'https://auth.dottape.dev/oauth/token',
      scopes: { profile: 'Read a stable subject specific to this app and environment', alias: 'Also read the account alias (simulated in sandbox)' },
    } },
    description: 'Authorization code with PKCE S256',
  });
  registry.registerComponent('securitySchemes', 'AppKey', {
    type: 'http', scheme: 'bearer', bearerFormat: 'API key',
    description: 'Keep the app key on the server. Its registration determines the environment.',
  });
  for (const [path, operationId, description, schema, security] of [
    ['/v1/me', 'getAppProfile', 'App-specific subject and optional alias', profile, { AccountOAuth: ['profile'] }],
    ['/v1/app', 'getApp', 'Registered app and environment', app, { AppKey: [] }],
    ['/v1/catalog', 'getAppCatalog', 'Sample catalog in sandbox or public catalog in production', catalog, { AppKey: [] }],
  ]) {
    registry.registerPath(createRoute({
      method: 'get', path, operationId, tags: ['Apps'], security: [security],
      responses: {
        200: { description, content: json(schema) },
        401: { description: 'Missing or invalid credential' },
        429: { description: 'Rate limit reached' },
        503: { description: 'Service unavailable' },
      },
    }));
  }
}
