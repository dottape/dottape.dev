import { siteGateway } from './site.mjs';

export function isProviderCallback(request, url) {
  if (url.origin !== 'https://api.dottape.dev') return false;
  if (url.pathname === '/auth/callback/google') return request.method === 'GET';
  return url.pathname === '/auth/callback/apple' && request.method === 'POST' && !url.search &&
    request.headers.get('content-type')?.split(';')[0].trim() === 'application/x-www-form-urlencoded';
}

// Service binding preserves the public URL and streams the original body to
// Hono. Never forward a caller-chosen origin or the private account surface.
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    const { origin, pathname } = url;
    if (origin === 'https://dottape.dev') return siteGateway(request, env.BACKEND);
    if (origin === 'https://api.dottape.dev' && ['/mcp','/.well-known/oauth-protected-resource',
      '/.well-known/oauth-protected-resource/mcp'].includes(pathname)) {
      if (url.search) return new Response(null, {status:400});
      if (!env.STUDIO) return new Response(null, {status:503});
      const relay = new Request(request);
      relay.headers.delete('cookie');
      if (pathname !== '/mcp') relay.headers.delete('authorization');
      return env.STUDIO.fetch(relay);
    }
    if (origin === 'https://api.dottape.dev' && pathname === '/openapi.json' &&
        (request.method === 'GET' || request.method === 'HEAD')) return env.BACKEND.fetch(request);
    if (origin === 'https://api.dottape.dev' && ['/v1/app','/v1/catalog','/v1/me'].includes(pathname)) {
      if (request.method !== 'GET' && !(request.method === 'OPTIONS' && pathname === '/v1/me')) {
        return new Response(null, {status:405});
      }
      const headers = new Headers();
      for (const name of ['authorization','cf-connecting-ip']) {
        if (request.headers.has(name)) headers.set(name,request.headers.get(name));
      }
      return env.APP_RESOURCES.fetch(new Request(url, {method:request.method,headers}));
    }
    if (isProviderCallback(request, url)) {
      // Only the initiating browser host can finish the session.
      const callback = new Request(request);
      callback.headers.delete('cookie');
      callback.headers.delete('authorization');
      return env.BACKEND.fetch(callback);
    }
    if (origin !== 'https://api.dottape.dev' ||
        !(/^\/api\/(analytics|registry|finance)\//.test(pathname) || pathname === '/api/community/thread')) {
      return new Response(null, { status: 404, headers: { 'X-Robots-Tag': 'noindex' } });
    }
    return env.BACKEND.fetch(request);
  },
};
