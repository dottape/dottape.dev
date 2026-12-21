import { OpenAPIHono } from '@hono/zod-openapi';
import { serveOpenAPI } from './openapi.mjs';
import { registerRoutes } from './routes.mjs';

export const api = registerRoutes(new OpenAPIHono());
serveOpenAPI(api);
