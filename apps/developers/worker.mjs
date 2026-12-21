import { WorkerEntrypoint } from 'cloudflare:workers';
import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import { bodyLimit } from 'hono/body-limit';
import { manage, inventory, decide } from './manage.mjs';
import { account, activeSession, logout } from './session.mjs';
import { play, publicRead } from './public-api.mjs';
import * as oauth from './oauth.mjs';

// This entrypoint is bound only to the private Gateway Worker. No HTTP review endpoint.
export class DevelopersAdmin extends WorkerEntrypoint {
  inventory(page) { return inventory(this.env, page); }
  decide(input) { return decide(this.env, oauth, input); }
}

const app = new OpenAPIHono();
const error = status => Response.json({error: 'request_failed'}, {status});
app.onError(() => error(503));
app.use('*', async (c, next) => {
  const request = c.req.raw;
  const { origin, pathname } = new URL(request.url);
  const dynamic = /^\/(?:account|manage|sandbox|production|_play|\.well-known)(?:\/|$)/.test(pathname);
  if (dynamic) {
    if (origin !== 'https://developers.dottape.dev' || request.url.length > 8192) return error(400);
    const ip = request.headers.get('CF-Connecting-IP') || 'local';
    const limiter = pathname === '/account/login' ? c.env.LOGIN_LIMIT : c.env.REQUEST_LIMIT;
    if (!(await limiter.limit({key:ip})).success) return error(429);
  }
  await next();
  const response = new Response(c.res.body,c.res);
  if (dynamic || pathname.endsWith('/apps/')) response.headers.set('Cache-Control','private, no-store');
  response.headers.set('X-Content-Type-Options','nosniff');
  response.headers.set('X-Frame-Options','DENY');
  response.headers.set('Referrer-Policy','no-referrer');
  // The edge injects its browser check with the nonce advertised here.
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))));
  response.headers.set('Content-Security-Policy', "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'nonce-" + nonce + "'");
  c.res = response;
});
app.use('*', bodyLimit({maxSize: 8192, onError: () => error(413)}));
app.all('/account/*', c => account(c.req.raw,c.env));
app.all('/_play/*', c => play(c.req.raw,c.env));
app.all('/manage/*', async c => {
  const request = c.req.raw;
  if (request.method === 'POST') {
    if (request.headers.get('Origin') !== 'https://developers.dottape.dev') return error(403);
    if (request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') return error(415);
    if (c.req.path === '/manage/logout') return logout(request,c.env);
  }
  const session = await activeSession(request,c.env);
  if (session && c.req.path === '/manage/session' && request.method === 'GET') {
    session.organizations = await c.env.ISSUER.developersOwned({subject:session.subject, grantId:session.grantId});
  }
  return manage(request,c.env,session,oauth);
});

for (const resource of ['app','catalog']) {
  app.openapi(createRoute({
    method:'get', path:'/{stage}/v1/' + resource,
    request:{params:z.object({stage:z.enum(['sandbox','production'])})},
    responses:{200:{description:'Application ' + resource},401:{description:'Invalid or disabled API key'}},
  }), async c => {
    const {stage} = c.req.valid('param');
    const key = c.req.header('Authorization')?.match(/^Bearer (dt_(sandbox|production)_[0-9a-f]{64})$/);
    if (!key || key[2] !== stage || new URL(c.req.url).search) return error(401);
    const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key[1]));
    const hash = Array.from(new Uint8Array(bytes),b => b.toString(16).padStart(2,'0')).join('');
    const client = await c.env.DB.prepare(`SELECT a.id,a.name,c.stage,c.client_id AS clientId
      FROM clients c JOIN apps a ON a.id=c.app_id WHERE c.key_hash=? AND c.stage=? AND c.enabled=1
      AND c.client_id IS NOT NULL AND (c.stage='sandbox' OR a.stage='production')`).bind(hash,stage).first();
    if (!client) return error(401);
    if (resource === 'app') return c.json(client);
    if (stage === 'production') return publicRead('/api/registry/v1/catalog','GET');
    return c.json({nodes:[],editions:[{
      digest:'0'.repeat(64),title:'Sandbox demo',version:'0.2',profile:'portable-alpha1',
      trackCount:0,occurrenceCount:0,editionCredits:[],replicas:[],
    }]});
  });
}
app.all('*', async c => {
  const request = c.req.raw;
  const session = c.req.path.endsWith('/oauth/authorize') ? await activeSession(request,c.env) : null;
  return await oauth.oauthFetch(request,c.env,c.executionCtx,session) ?? c.env.ASSETS.fetch(request);
});

export default app;
