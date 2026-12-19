import { applications, expireApplications } from './registry/applications.mjs';
import { increment, referringDomain } from './observatory/referrals.mjs';
import { telemetry } from './observatory/telemetry.mjs';
import { observatory } from './observatory/api.mjs';
import { dispatch } from './observatory/scheduler.mjs';
import { live } from './registry/live.mjs';
import { collect, prune, weekly } from './registry/counts.mjs';
import { codes, language, localPath, markdownPath } from './src/i18n/languages.ts';
import { summary, syncFinance } from './finance/sync.mjs';
import { reportLines } from './finance/display.mjs';
import { pullDiscussion } from './community/import.mjs';
import { community } from './community/index.mjs';
import { analyticsResponse } from './analytics.mjs';
import { metaEvent } from './meta-events.mjs';
import { demos } from './registry/pins.mjs';
import { catalog } from './registry/catalog.mjs';
import { refreshRegistry } from './registry/monitor.mjs';

function preferenceWeights(accept) {
  const weights = new Map();
  for (const range of accept.toLowerCase().split(',')) {
    const [type, ...params] = range.split(';').map(part => part.trim());
    const q = params.find(part => /^q\s*=/.test(part));
    const value = q?.split('=')[1].trim() ?? '1';
    if (/^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(value)) {
      weights.set(type, Math.max(weights.get(type) ?? 0, Number(value)));
    }
  }
  return weights;
}

// Require an explicit Markdown preference. Browser wildcards alone keep HTML.
function prefersMarkdown(weights) {
  const markdown = weights.get('text/markdown') ?? 0;
  const html = weights.get('text/html') ?? weights.get('text/*') ?? weights.get('*/*') ?? 0;
  return markdown > 0 && markdown >= html;
}

function homepageLanguage(request) {
  // Bot Management is optional. User agents are only a routing hint.
  const agent = request.headers.get('User-Agent') ?? '';
  if (request.cf?.botManagement?.verifiedBot || request.cf?.verifiedBotCategory ||
      /bot\b|crawler|spider|chatgpt-user|claude-user|perplexity-user|meta-external|facebookexternalhit|google-inspectiontool/i.test(agent)) return 'en';

  const saved = request.headers.get('Cookie')?.match(/(?:^|;\s*)dottape\.language=([^;]+)/)?.[1];
  if (codes.includes(saved)) return saved;
  let choice = 'en';
  let best = 0;
  for (const [tag, weight] of preferenceWeights(request.headers.get('Accept-Language') ?? '')) {
    const code = tag.split('-')[0];
    if (weight > best && codes.includes(code)) {
      choice = code;
      best = weight;
    }
  }
  return choice;
}

// Keep bundled previews available offline. Only explicit download links use a
// currently active public replica, so loading a Playground page is never a delivery.
async function downloadLinks(response, db) {
  const snapshot = await catalog(new Request('https://dottape.dev/api/registry/v1/catalog'), db);
  if (!snapshot.ok) return response;
  const { editions } = await snapshot.json();
  const links = new Map(demos.slice(0, 2).map(demo => [
    demo.profile === 'illustrated' ? 'harbour-lights-illustrated.tape' : 'harbour-lights.tape',
    editions.find(entry => entry.digest === demo.edition)?.replicas[0]?.url,
  ]));
  const result = new HTMLRewriter().on('a[download]', {
    element(anchor) {
      const url = links.get(anchor.getAttribute('download'));
      const original = anchor.getAttribute('href');
      if (!url || !original?.startsWith('/_astro/')) return;
      anchor.setAttribute('data-preview', original);
      anchor.setAttribute('href', url);
      anchor.setAttribute('rel', 'noreferrer');
    },
  }).transform(response);
  result.headers.delete('ETag');
  result.headers.delete('Last-Modified');
  result.headers.set('Cache-Control', 'no-store');
  return result;
}

export default {
  async scheduled(_event, env) {
    const jobs = await Promise.allSettled([env.COMMUNITY_BOARD === 'openheard' ? undefined : pullDiscussion(env), syncFinance(env), expireApplications(env), refreshRegistry(env.REGISTRY, fetch, Date.now(), env)
      .then(checks => dispatch(env, checks, Date.now())), prune(env.REGISTRY)]);
    const failed = jobs.find(job => job.status === 'rejected');
    if (failed) throw failed.reason;
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/analytics/events/v1') return telemetry(request, env);
    if (url.pathname.startsWith('/api/analytics/v1/')) return observatory(request, env, ctx);
    if (url.pathname === '/api/analytics/meta') return metaEvent(request, env);
    if (url.pathname === '/api/registry/v1/applications') return applications(request, env);
    if (url.pathname === '/api/registry/v1/catalog') return catalog(request, env.REGISTRY);
    if (url.pathname.startsWith('/api/community/')) return community(request, env);
    if (url.pathname === '/api/analytics/play' || url.pathname === '/api/analytics/delivery') {
      return collect(request, env);
    }
    if (url.pathname === '/api/analytics/live') return live(request, env.REGISTRY);
    if (url.pathname === '/api/analytics/weekly' || url.pathname === '/api/analytics/metrics') {
      return env.REGISTRY ? weekly(request, env.REGISTRY) : analyticsResponse(request, env.ANALYTICS_SNAPSHOT);
    }
    if (url.pathname === '/api/finance/summary') {
      if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
      return new Response(request.method === 'HEAD' ? null : JSON.stringify(await summary(env)),
        { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
    }
    const { ASSETS } = env;
    const direct = /^\/markdown\/(?:it\/|fr\/|es\/)?open-finance\.md$/.test(url.pathname);
    const dynamic = env.FINANCE_DB && (direct || /^\/(?:it\/|fr\/|es\/)?open-finance\/$/.test(url.pathname));
    if (!['GET', 'HEAD'].includes(request.method) || (!url.pathname.endsWith('/') && !direct) ||
        url.pathname.endsWith('/index/') || url.pathname.includes('//')) {
      return ASSETS.fetch(request);
    }

    let asset;
    if (dynamic) {
      request = new Request(request);
      for (const key of ['If-None-Match', 'If-Modified-Since', 'Range']) request.headers.delete(key);
    }
    const accept = preferenceWeights(request.headers.get('Accept') ?? '');
    const markdown = !direct && prefersMarkdown(accept);
    const homepage = !markdown && url.pathname === '/' && !url.searchParams.has('lang');
    if (markdown) {
      url.pathname = markdownPath(url.pathname);
      asset = await ASSETS.fetch(new Request(url, request));
    } else if (homepage && accept.get('text/html') > 0) {
      const lang = homepageLanguage(request);
      if (lang !== 'en') {
        url.pathname = localPath('/', lang);
        asset = Response.redirect(url, 302);
      }
    }
    if (!asset || asset.status === 404) asset = await ASSETS.fetch(request);

    let response = new Response(asset.body, asset);
    if (dynamic && asset.status === 200) {
      if (request.method === 'GET') {
        const lang = language(url.pathname.replace(/^\/markdown\//, '/'));
        const lines = reportLines(lang, await summary(env));
        let body = await response.text();
        reportLines(lang).forEach((line, i) => { body = body.replace(line, lines[i]); });
        response = new Response(body, asset);
      }
      for (const key of ['Content-Length', 'Content-Encoding', 'Last-Modified', 'ETag', 'Accept-Ranges']) response.headers.delete(key);
      response.headers.set('Cache-Control', 'no-store');
    }
    response.headers.append('Vary', 'Accept');
    if (homepage) {
      response.headers.append('Vary', 'Accept-Language, Cookie, User-Agent');
      response.headers.set('Cache-Control', 'private, no-store');
    }
    if (url.origin !== 'https://dottape.dev' || response.status >= 400) {
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    }
    if (/^\/(?:it\/|fr\/|es\/)?nodes\/$/.test(url.pathname)) {
      response.headers.set('X-Robots-Tag','noindex, nofollow');
      response.headers.set('Referrer-Policy','no-referrer');
      response.headers.set('Cache-Control','private, no-store');
      return response;
    }
    if (env.REGISTRY && !markdown && ctx?.waitUntil) {
      const domain = referringDomain(request,response);
      if (domain) ctx.waitUntil(increment(env,domain,Date.now()).catch(()=>{}));
    }
    if (env.REGISTRY && !markdown && request.method === 'GET' && response.status === 200 &&
        /^\/(?:it\/|fr\/|es\/)?(?:examples|playground)\/$/.test(url.pathname)) {
      return downloadLinks(response, env.REGISTRY);
    }
    return response;
  },
};
