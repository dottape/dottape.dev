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
    if (origin === 'https://api.dottape.dev' && pathname === '/openapi.json' &&
        (request.method === 'GET' || request.method === 'HEAD')) return env.BACKEND.fetch(request);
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
