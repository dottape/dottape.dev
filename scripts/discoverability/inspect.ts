import { canonical, type Config } from './config.ts';
import { digest } from './http.ts';

const decode = (s: string) => s.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'");
const plain = (s: string) => decode(s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
const attrs = (tag: string) => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)]
  .map(([, key, a, b, c]) => [key.toLowerCase(), decode(a ?? b ?? c)]));

export function structuredData(html: string, url: string) {
  try {
    const nodes = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].flatMap(([, tag, body]) => {
      if (attrs(tag).type !== 'application/ld+json') return [];
      const data = JSON.parse(body);
      if (data['@context'] !== 'https://schema.org') throw Error();
      return data['@graph'] ?? [data];
    });
    return nodes.length > 0 && nodes.every(n => n['@type'] && URL.canParse(n['@id']) && n['@id'].startsWith(canonical + '/')) &&
      nodes.some(n => n.url === url);
  } catch {
    return false;
  }
}

// Inspect the static Astro output without running page scripts or downloading embeds.
export function inspect(html: string, path: string) {
  const clean = html.replace(/<!--[\s\S]*?-->|<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const main = clean.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '';
  const content = plain(main);
  const tags = (name: string) => [...clean.matchAll(new RegExp('<' + name + '\\b[^>]*>', 'gi'))].map(m => attrs(m[0]));
  const metadata = tags('meta');
  const get = (key: string) => metadata.find(t => (t.name || t.property)?.toLowerCase() === key)?.content;
  const links = tags('link');
  const canonicals = links.filter(t => t.rel === 'canonical');
  return {
    main: /<h1\b/i.test(main) && content.length >= 40,
    fingerprint: digest(content),
    title: plain(clean.match(/<title\b[^>]*>(.*?)<\/title>/is)?.[1] ?? ''),
    description: get('description')?.trim(), lang: tags('html')[0]?.lang,
    canonical: canonicals.length === 1 ? canonicals[0].href : undefined,
    robots: metadata.filter(t => /^(robots|googlebot|bingbot)$/i.test(t.name)).map(t => t.content).join(','),
    image: get('og:image'),
    social: Boolean(get('og:title') && get('og:description') && get('og:url') === canonical + path && get('twitter:card')),
    structured: structuredData(html, canonical + path),
    ids: new Set([...clean.matchAll(/\sid=["']([^"']+)["']/gi)].map(m => m[1])),
    hrefs: tags('a').map(t => t.href).filter(Boolean),
    markdown: links.find(t => t.type === 'text/markdown' && t.rel === 'alternate')?.href,
  };
}

export type Page = ReturnType<typeof inspect>;

export function metadataIssues(page: Page, path: string, mode: Config['mode'], header = '') {
  const failures: string[] = [];
  if (!page.main) failures.push('Missing static main content or h1');
  if (page.canonical !== canonical + path) failures.push('Incorrect or duplicate canonical');
  const blocked = /\b(noindex|none)\b/i;
  if (mode === 'production' && (blocked.test(header) || blocked.test(page.robots))) failures.push('noindex');
  if (mode === 'preview' && !blocked.test(header) && !blocked.test(page.robots)) failures.push('Indexable preview');
  if (!page.title || !page.description || !page.lang) failures.push('Missing title, description or language');
  return failures;
}

export function brokenLinks(pages: Map<string, Page>, listed: Set<string>) {
  let errors = 0;
  for (const [path, page] of pages) for (const href of page.hrefs) {
    const url = URL.parse(href, canonical + path);
    if (!url) { errors++; continue; }
    if (url.origin !== canonical) continue;
    if (!listed.has(url.pathname)) {
      if (!/\.(?:txt|md|tape|xml|png|svg|json|pdf|zip)$/i.test(url.pathname)) errors++;
      continue;
    }
    const target = pages.get(url.pathname);
    if (target && url.hash) {
      try {
        if (!target.ids.has(decodeURIComponent(url.hash.slice(1)))) errors++;
      } catch {
        errors++;
      }
    }
  }
  return errors;
}

export function privateMaterial(text: string) {
  return /(?:^|[>\s"'(/])(?:PROJECT_CONTEXT\.md|AGENTS\.md|\.env(?:\.\w+)?|\.git\/config|docs\/discoverability\/|\/Users\/[^/]+\/)|-----BEGIN [\w ]*PRIVATE KEY-----|\b(?:ghp_|github_pat_|AKIA)[a-zA-Z0-9_]{16,}/m.test(text);
}
