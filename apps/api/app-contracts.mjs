import { createRoute, z } from '@hono/zod-openapi';
import { publicRoutes } from './public-contracts.mjs';
import { organizationTypes } from '../shared/organization-types.mjs';

const role = z.enum(['owner', 'admin', 'member']);
const organization = z.object({
  id: z.string(), name: z.string(), role: role.optional(),
  publicProfile: z.object({
    username: z.string().regex(/^[a-z][a-z0-9_]{2,23}$/),
    types: z.array(z.enum(organizationTypes)).min(1), verified: z.boolean(),
  }).optional(),
  members: z.array(z.object({ id: z.string(), role })).optional(),
});
const profile = z.object({
  subject: z.string(), alias: z.string().optional(), organizations: z.array(organization).optional(),
});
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
      scopes: { profile: 'Read a stable subject specific to this app and environment', alias: 'Also read the account alias (simulated in sandbox)',
        'organizations:read': 'Read selected organization names and app-specific IDs',
        'memberships:read': 'Read your current role in each selected organization. Requires organizations:read.',
        'members:read': 'Read member IDs and roles as owner or admin. Requires both organization and membership scopes.',
        'organization-profiles:read': 'Read public usernames, categories and verification across apps. Requires organizations:read.',
      },
    } },
    description: 'Authorization code with PKCE S256',
  });
  registry.registerComponent('securitySchemes', 'AppKey', {
    type: 'http', scheme: 'bearer', bearerFormat: 'API key',
    description: 'Keep the app key on the server. Its registration determines the environment.',
  });
  for (const [path, operationId, description, schema, security] of [
    ['/v1/me', 'getAppProfile', 'App-specific subject, optional alias and authorized organizations', profile, { AccountOAuth: ['profile'] }],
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
