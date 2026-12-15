import { language, markdownPath } from './src/i18n/languages.ts';
import { summary, syncFinance } from './finance/sync.mjs';
import { reportLines } from './finance/display.mjs';
import { pullDiscussion } from './community/import.mjs';
import { community } from './community/index.mjs';

// Require an explicit Markdown preference. Browser wildcards alone keep HTML.
function prefersMarkdown(accept) {
  const weights = new Map();
  for (const range of accept.toLowerCase().split(',')) {
    const [type, ...params] = range.split(';').map(part => part.trim());
    const q = params.find(part => /^q\s*=/.test(part));
    const value = q?.split('=')[1].trim() ?? '1';
    if (/^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(value)) {
      weights.set(type, Math.max(weights.get(type) ?? 0, Number(value)));
    }
  }
  const markdown = weights.get('text/markdown') ?? 0;
  const html = weights.get('text/html') ?? weights.get('text/*') ?? weights.get('*/*') ?? 0;
  return markdown > 0 && markdown >= html;
}

export default {
  async scheduled(_event, env) {
    const jobs = await Promise.allSettled([pullDiscussion(env), syncFinance(env)]);
    const failed = jobs.find(job => job.status === 'rejected');
    if (failed) throw failed.reason;
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/community/')) return community(request, env);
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
    if (!direct && prefersMarkdown(request.headers.get('Accept') ?? '')) {
      url.pathname = markdownPath(url.pathname);
      asset = await ASSETS.fetch(new Request(url, request));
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
    if (url.origin !== 'https://dottape.dev' || response.status >= 400) {
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    }
    return response;
  },
};
