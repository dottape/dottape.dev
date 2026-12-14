import { markdownPath } from './src/i18n/languages.ts';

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
  async fetch(request, { ASSETS }) {
    const url = new URL(request.url);
    if (!['GET', 'HEAD'].includes(request.method) || !url.pathname.endsWith('/') ||
        url.pathname.endsWith('/index/') || url.pathname.includes('//')) {
      return ASSETS.fetch(request);
    }

    let asset;
    if (prefersMarkdown(request.headers.get('Accept') ?? '')) {
      url.pathname = markdownPath(url.pathname);
      asset = await ASSETS.fetch(new Request(url, request));
    }
    if (!asset || asset.status === 404) asset = await ASSETS.fetch(request);

    const response = new Response(asset.body, asset);
    response.headers.append('Vary', 'Accept');
    if (url.origin !== 'https://dottape.dev' || response.status >= 400) {
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    }
    return response;
  },
};
