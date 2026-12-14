import { markdownPath } from './src/i18n/languages.ts';

// Require an explicit Markdown preference. Browser wildcards alone keep HTML.
function prefersMarkdown(accept) {
  const weights = new Map();
  for (const range of accept.toLowerCase().split(',')) {
    const [type, ...params] = range.split(';').map(part => part.trim());
    const q = params.find(part => part.startsWith('q='));
    const weight = q === undefined ? 1 : Number(q.slice(2));
    if (weight >= 0 && weight <= 1) weights.set(type, weight);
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
    return response;
  },
};
