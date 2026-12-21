import { canonical, type Config } from './config.ts';
import { digest } from './http.ts';

import { parse, type DefaultTreeAdapterTypes as Tree } from 'parse5';

// Walk static HTML in document order without running scripts or loading resources.
function readHtml(html: string) {
  const elements: { name: string; attrs: Record<string, string> }[] = [];
  const titles: string[] = [];
  const data: string[] = [];
  const content: string[] = [];
  const headings: Tree.Element[] = [];
  const pending: { node: Tree.ChildNode; inMain: boolean }[] = [];
  function enqueue(parent: Tree.ParentNode, inMain: boolean) {
    for (let i = parent.childNodes.length - 1; i >= 0; i--) {
      pending.push({ node: parent.childNodes[i], inMain });
    }
  }
  enqueue(parse(html), false);
  while (pending.length) {
    const { node, inMain } = pending.pop()!;
    if ('value' in node && inMain) content.push(node.value);
    if (!('tagName' in node)) continue;
    const name = node.tagName;
    if (['template', 'noscript', 'style'].includes(name)) continue;
    const attrs = Object.fromEntries(node.attrs.map(a => [a.name, a.value]));
    elements.push({ name, attrs });
    if (name === 'script' || name === 'title') {
      const body = node.childNodes.map(n => 'value' in n ? n.value : '').join('');
      if (name === 'title' && node.namespaceURI === 'http://www.w3.org/1999/xhtml') titles.push(body.trim());
      if (name === 'script' && attrs.type === 'application/ld+json') data.push(body);
      continue;
    }
    if (inMain && name === 'h1') headings.push(node);
    enqueue(node, (inMain || name === 'main') && name !== 'svg');
  }
  const tags = (name: string) => elements.filter(el => el.name === name).map(el => el.attrs);
  const ids = new Set(elements.map(el => el.attrs.id).filter(Boolean));
  return { elements, tags, ids, headings, data, titles, content: content.join(' ').replace(/\s+/g, ' ').trim() };
}

export function structuredData(html: string, url: string) {
  return validSchema(readHtml(html).data, url);
}

function validSchema(scripts: string[], url: string) {
  try {
    const nodes = scripts.flatMap(body => {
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
  const { tags, ids, headings, data, titles, content } = readHtml(html);
  const metadata = tags('meta');
  const get = (key: string) => metadata.find(t => (t.name || t.property)?.toLowerCase() === key)?.content;
  const links = tags('link');
  const canonicals = links.filter(t => t.rel === 'canonical');
  return {
    main: headings.length > 0 && content.length >= 40,
    fingerprint: digest(content),
    title: titles[0] ?? '',
    description: get('description')?.trim(), lang: tags('html')[0]?.lang,
    canonical: canonicals.length === 1 ? canonicals[0].href : undefined,
    robots: metadata.filter(t => /^(robots|googlebot|bingbot)$/i.test(t.name)).map(t => t.content).join(','),
    image: get('og:image'),
    social: Boolean(get('og:title') && get('og:description') && get('og:url') === canonical + path && get('twitter:card')),
    structured: validSchema(data, canonical + path),
    ids,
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
