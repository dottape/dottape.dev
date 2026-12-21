import { Hono } from 'hono';
import { registerRoutes } from './routes.mjs';

export const api = registerRoutes(new Hono());
