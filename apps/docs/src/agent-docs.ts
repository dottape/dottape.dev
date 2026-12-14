import { pages } from '../content.mjs';
import { codes, localPath, type Language } from './i18n/languages';

// Only entries in the site's public page registry receive routes. The raw
// sources retain Mermaid, headings and code blocks without Starlight markup.
const sources = import.meta.glob<string>(
  ['../../../docs/**/*.md', '../../../spec/**/*.md', '../../../translations/**/*.md'],
  { query: '?raw', import: 'default' }
);
export const slugs = Object.keys(pages) as (keyof typeof pages)[];

export function documents() {
  return codes.flatMap(lang => slugs.map(slug => ({
    params: { document: localPath('/' + slug, lang).slice(1) },
    props: { lang, slug },
  })));
}

export async function markdown(site: URL, slug: keyof typeof pages, lang: Language) {
  const source = lang === 'en' ? pages[slug] : `translations/${lang}/${slug}.md`;
  const text = await sources['../../../' + source]();
  const suffix = lang === 'en' ? '' : '-' + lang;
  return text.replaceAll('](/', '](' + new URL(localPath('/', lang), site))
    .replace(/\]\((?:\.\.\/)?figures\/[\w-]+\.svg "Fig\. (\d+)/g,
      (_, number) => `](${site}drawings/fig-${number}${suffix}.svg "Fig. ${number}`);
}

export async function englishDocuments(site: URL) {
  return Promise.all(slugs.map(async slug => {
    const body = await markdown(site, slug, 'en');
    const title = body.split('\n', 1)[0].slice(2);
    return { slug, body, link: `[${title}](${site}markdown/${slug}.md)` };
  }));
}

export const introduction = `# DotTape

> DotTape is an independent open standard for digital cassettes. Artists and curators tell stories across two finite sides.

The English v0.1 specification is the canonical working draft. Translations are informative. The decision register distinguishes adopted rules from proposals. Examples and RFCs do not define additional requirements.`;
