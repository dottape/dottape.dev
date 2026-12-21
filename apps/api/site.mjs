// These operations need the site's host-only session or consent cookie. Only
// the path changes inside the private binding. The handlers still validate
// Origin, content type, capabilities and consent on the original request.
const routes = new Map([
  ['/api/site/code', '/api/community/code?rfc=0006'],
  ['/api/site/verify', '/api/community/verify?rfc=0006'],
  ['/api/site/logout', '/api/community/logout?rfc=0006'],
  ['/api/site/github', '/api/community/github?rfc=0006'],
  ['/api/site/username', '/api/community/username'],
  ['/api/site/username/profile', '/api/community/username/profile'],
  ['/api/site/applications', '/api/registry/v1/applications'],
  ['/api/site/meta', '/api/analytics/meta'],
]);
const reject = status => new Response(null, { status, headers: {
  'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex', 'Cross-Origin-Resource-Policy': 'same-origin',
} });

export function siteGateway(request, backend, site = 'https://dottape.dev') {
  const { origin, pathname, search } = new URL(request.url);
  const target = routes.get(pathname);
  if (origin !== site || !target) return reject(404);
  const read = request.method === 'GET';
  const applications = pathname === '/api/site/applications';
  if (read ? !applications && pathname !== '/api/site/username' : request.method !== 'POST') return reject(405);
  if (search && !(read && applications && /^\?page=\d{1,6}$/.test(search))) return reject(400);
  const h = request.headers;
  if (h.has('authorization') || h.get('sec-fetch-site') !== 'same-origin' ||
      ((!read || h.has('origin')) && h.get('origin') !== site)) return reject(403);
  return backend.fetch(new Request(site + target + search, request));
}
