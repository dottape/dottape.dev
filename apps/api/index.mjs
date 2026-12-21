import { OpenAPIHono } from '@hono/zod-openapi';
import { registerRoutes } from './routes.mjs';

export const api = registerRoutes(new OpenAPIHono());
