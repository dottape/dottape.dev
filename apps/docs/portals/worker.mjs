import { renderNetwork, nodeStatus } from './network.mjs';
import { renderRegistry } from './registry.mjs';
import { renderObservatory, reportQuery } from './observatory.mjs';
import { renderStats } from './stats.mjs';
import { demos } from '../registry/pins.mjs';

const portals = { network: renderNetwork, registry: renderRegistry, stats: renderStats };
const catalog = '/api/registry/v1/catalog';
const live = '/api/analytics/live';
const weekly = '/api/analytics/weekly';
const origin = 'https://api.dottape.dev';
const paths = ['/', '/it/', '/fr/', '/es/'];
const responseHeaders = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; frame-src 'self'; connect-src 'self'; style-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
  'Content-Signal': 'ai-train=yes, search=yes, ai-input=yes',
  'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
};
const read = (path, base = origin) => fetch(base + path, { redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(8000) });
async function json(path, base) {
  const result = await read(path, base);
  if (!result.ok) throw Object.assign(new Error('Public API unavailable'),{status:result.status});
  return result.json();
}

export default {
  async fetch(request, env) {
    const { method } = request;
    if (!['GET', 'HEAD'].includes(method)) return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    const url = new URL(request.url);
    const local = ['127.0.0.1','localhost'].includes(url.hostname);
    const base = local ? 'http://127.0.0.1:8816' : origin;
    const portal = local ? url.pathname.split('/')[1] : url.hostname.split('.')[0];
    const asset = path => env.ASSETS.fetch(new Request(url.origin + path, { method: 'GET' }));
    if (/^\/(?:cassette-(?:en|it|fr|es)\.svg|art\/[a-f0-9]{64}\.png)$/.test(url.pathname)) {
      return env.ASSETS.fetch(request);
    }
    if (['/portal.css','/blueprint-theme.js','/favicon.svg','/refresh.js','/live.js'].includes(url.pathname)) return env.ASSETS.fetch(request);
    if (!Object.hasOwn(portals, portal) || (!local && url.hostname !== portal + '.dottape.dev')) return new Response(null, { status: 404 });
    const path = local ? url.pathname.slice(portal.length + 1) : url.pathname;
    const site = 'https://' + portal + '.dottape.dev';
    const send = (body, type) => new Response(method === 'HEAD' ? null : body, { headers: { 'Content-Type': type + '; charset=utf-8' } });
    if (path === '/robots.txt') return send('User-agent: *\nAllow: /\nSitemap: ' + site + '/sitemap.xml\n', 'text/plain');
    if (path === '/sitemap.xml') return send('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      paths.map(p => '<url><loc>' + site + p + '</loc></url>').join('') + '</urlset>', 'application/xml');
    if (paths.includes(path + '/')) return Response.redirect(url.origin + url.pathname + '/' + url.search, 308);
    try {
      if (portal === 'stats' && /^\/api\/analytics\/v1\/(?:overview|ecosystem|audience|acquisition|adoption|listening|bots|music|web|github|community|network|infrastructure|methodology|incidents|properties|sources|metrics|openapi\.json)$/.test(path)) {
        const headers = new Headers();
        for (const key of ['Accept','If-None-Match']) {
          if (request.headers.has(key)) headers.set(key,request.headers.get(key));
        }
        const upstream = await fetch(base + path + url.search, {
          method, headers, redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(8000),
        });
        return new Response(method === 'HEAD' ? null : upstream.body, { status: upstream.status, headers: upstream.headers });
      }
      if ((portal === 'registry' && [catalog, '/v1/catalog'].includes(path)) ||
          (portal === 'stats' && [live, weekly, '/api/analytics/metrics'].includes(path))) {
        const upstream = await read(portal === 'registry' ? catalog + url.search : path === live ? live + url.search : path, base);
        return new Response(method === 'HEAD' ? null : upstream.body, { status: upstream.status, headers: upstream.headers });
      }
      if (!paths.includes(path)) return new Response(null, { status: 404 });
      const lang = path.split('/')[1] || 'en';
      const edition = url.searchParams.get('edition');
      const detail = portal === 'registry' && demos.some(pin => pin.edition === edition);
      const period = url.searchParams.get('period');
      const observatory = portal === 'stats' && reportQuery(url);
      const report = ['today','7d','30d','12m','all'].includes(period) ? live + '?period=' + period : live;
      let invalidFilters = false;
      const [shell, directory, stats] = await Promise.all([
        asset('/' + portal + '/' + lang + '/'),
        portal === 'stats' ? json(catalog,base).catch(()=>null) : json(catalog + (detail ? '?edition=' + edition : ''), base),
        portal === 'stats' ? json(observatory || report, base).catch(error => {
          invalidFilters = Boolean(observatory) && error.status===400;
          return null;
        }) : null,
      ]);
      if (!shell.ok) throw new Error('Missing shell');
      const page = await shell.text();
      const content = (observatory ? renderObservatory : portals[portal])({ lang, catalog: directory, url, snapshot: stats, invalidFilters, detail: detail && directory.editions[0] });
      const headers = new Headers(responseHeaders);
      // Cloudflare reuses the response nonce for its same-origin JS detection.
      const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))));
      headers.set('Content-Security-Policy', headers.get('Content-Security-Policy')
        .replace("script-src 'self'", "script-src 'self' 'nonce-" + nonce + "'"));
      if (url.search) headers.set('X-Robots-Tag', 'noindex, follow');
      if (portal === 'stats' && !stats && !invalidFilters) {
        headers.set('Retry-After', '30');
        headers.set('X-Robots-Tag', 'noindex');
      }
      const html = page.replace('__PORTAL_CONTENT__', () =>
        (portal === 'stats' ? nodeStatus(lang,directory) : '') + content);
      return new Response(method === 'HEAD' ? null : html, { headers, status: invalidFilters ? 400 : portal === 'stats' && !stats ? 503 : 200 });
    } catch (error) {
      if (local) console.error(error.message);
      return new Response(method === 'HEAD' ? null : 'DotTape · Temporarily unavailable', {
        status: 503, headers: { 'Retry-After': '60', 'Cache-Control': 'no-store' },
      });
    }
  },
};
