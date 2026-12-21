import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { docDescription } from './src/i18n/descriptions.ts';
import { expenseReport } from './finance.mjs';
import { reportLines } from './finance/display.mjs';
import { codes } from './src/i18n/languages.ts';
import { localDrawing } from './artwork.mjs';
import { renderFigures } from './figures.mjs';
import { unstreamText } from './src/i18n/unstream.ts';

// Astro bundles this module into a temporary directory during static rendering.
const root = resolve(process.cwd(), basename(process.cwd()) === 'docs' && basename(dirname(process.cwd())) === 'apps' ? '../..' : '.');
const drawings = join(root, 'apps/docs/public/drawings');
const generated = join(root, 'apps/docs/src/content/docs/generated');
const ledger = 'apps/docs/public/open-finance.csv';

// Only explicitly selected public sources enter the build.
export const pages = {
  'spec/v0.2': 'spec/v0.2/index.md',
  'spec/v0.1': 'spec/v0.1/index.md',
  manifesto: 'docs/manifesto.md',
  artists: 'docs/artists.md',
  curators: 'docs/curators.md',
  listeners: 'docs/listeners.md',
  listen: 'docs/listen.md',
  principles: 'docs/principles.md',
  glossary: 'docs/glossary.md',
  'domain-model': 'docs/domain-model.md',
  governance: 'docs/governance.md',
  'open-finance': 'docs/open-finance.md',
  'open-analytics': 'docs/open-analytics.md',
  contributors: 'docs/contributors.md',
  'founding-contributors': 'docs/founding-contributors.md',
  community: 'docs/rfc-review.md',
  privacy: 'docs/privacy.md',
  roadmap: 'docs/roadmap.md',
  changelog: 'docs/changelog.md',
  decisions: 'docs/decisions.md',
  'adr/0001': 'docs/adr/0001-documentation.md',
  'adr/0002': 'docs/adr/0002-packaging.md',
  'adr/0003': 'docs/adr/0003-certificate-network.md',
  'rfc/0001': 'docs/rfc/0001-timing.md',
  'rfc/0002': 'docs/rfc/0002-federation.md',
  'rfc/0003': 'docs/rfc/0003-ownership.md',
  'rfc/0004': 'docs/rfc/0004-package-and-certificate.md',
  'rfc/0005': 'docs/rfc/0005-portable-audio.md',
  'rfc/0006': 'docs/rfc/0006-track-rights.md',
  'rfc/0007': 'docs/rfc/0007-edition-identity.md',
  'rfc/0008': 'docs/rfc/0008-exact-timing.md',
  'rfc/0009': 'docs/rfc/0009-authorship.md',
  'rfc/0010': 'docs/rfc/0010-private-delivery.md',
  'rfc/0011': 'docs/rfc/0011-federation-continuity.md',
  'rfc/0012': 'docs/rfc/0012-compatibility.md',
  'rfc/0013': 'docs/rfc/0013-peer-network.md',
  'rfc/0014': 'docs/rfc/0014-three-tape-storage.md',
  'rfc/0015': 'docs/rfc/0015-dottracks.md',
  'rfc/0016': 'docs/rfc/0016-peer-verification.md',
  'rfc/0017': 'docs/rfc/0017-peer-privacy.md',
  'rfc/0018': 'docs/rfc/0018-network-governance.md',
  'open-questions': 'docs/open-questions.md',
};

export function publicSource(slug, lang) {
  if (!Object.hasOwn(pages, slug) || !codes.includes(lang)) throw new Error('Unknown public document');
  const path = lang === 'en' ? pages[slug] : 'translations/' + lang + '/' + slug + '.md';
  const source = readFileSync(join(root, path), 'utf8');
  if (slug !== 'open-finance') return source;
  return source.replace('<!-- expense-ledger -->', expenseReport(readFileSync(join(root, ledger), 'utf8'), lang))
    .replace('<!-- finance-summary -->', reportLines(lang).join('\n\n'));
}

// Each numbered H2 pairs with /avatars/NNN.jpg. The last section explains how to participate.
export function foundingContributors(lang) {
  const [header, ...sections] = publicSource('founding-contributors', lang).trim().split(/^## /m);
  const [title, intro] = header.slice(2).trim().split('\n\n');
  const [how, ...notes] = sections.pop().split('\n\n');
  const invitation = /^\[(.+)\]\(\/community\/\)$/.exec(notes.pop());
  if (!invitation) throw new Error('Missing contribution link in ' + lang);
  const entries = sections.map(section => {
    const match = /^(\d{3}) · (.+)\n\n\*\*(.+)\*\*\n\n([\s\S]+)$/.exec(section.trim());
    if (!match) throw new Error('Invalid contributor entry in ' + lang);
    const [, number, name, badge, story] = match;
    return { number, name, badge, story };
  });
  return { title, intro, entries, how, notes, join: invitation[1] };
}

function termAnchor(name) {
  return 'term-' + name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
}

// All translations follow the English glossary order. Keep citations language-independent.
export function glossaryTerms(lang) {
  const pattern = /^- \*\*([^*\n]+)\*\* — (.+)$/gm;
  const canonical = [...publicSource('glossary', 'en').matchAll(pattern)];
  const entries = lang === 'en' ? canonical : [...publicSource('glossary', lang).matchAll(pattern)];
  if (entries.length !== canonical.length) throw new Error('Review glossary alignment for ' + lang);
  return entries.map(([, name, description], i) => ({
    anchor: termAnchor(canonical[i][1]), name, description: description.replaceAll('`', ''),
  }));
}

export function documentPage(slug, lang) {
  let markdown = publicSource(slug, lang);
  if (lang === 'en' && slug.startsWith('spec/')) {
    // Keep absolute links in the standalone draft, but stay on this host in previews.
    markdown = markdown.replaceAll('](https://dottape.dev/', '](/');
  } else if (lang !== 'en') {
    markdown = markdown.replaceAll('](/', '](/' + lang + '/')
      .replace(/\]\(https:\/\/dottape\.dev\/(spec\/v\d+\.\d+\/)\)/g, '](/$1?lang=en)');
  }
  // Fragment links belong to the presentation, never the canonical draft.
  if (slug === 'spec/v0.1' || slug === 'glossary') {
    const terms = slug === 'glossary' ? new Map(glossaryTerms(lang).map(term => [term.name, term.anchor])) : undefined;
    markdown = markdown.replace(/^- \*\*([^*\n]+)\*\*/gm, (line, label) => {
      const id = terms ? terms.get(label) : label.match(/^DT-\d+/)?.[0];
      if (!id) return line;
      return '- <a id="' + id + '" href="#' + id + '">**' + label + '**</a>';
    });
  }
  if (slug === 'open-finance') markdown = markdown.replace('https://dottape.dev/open-finance.csv', '/open-finance.csv');
  return renderPage(externalLinks(markdown, lang), docDescription(slug, lang));
}

export function renderPage(source, description) {
  const match = /^# (.+)\n\n([\s\S]+)$/.exec(source);
  if (!match) throw new Error('Public Markdown needs a first-line H1 followed by a blank line.');
  const [, title, body] = match;
  const summary = description ? '\ndescription: ' + JSON.stringify(description) : '';
  return `---\ntitle: ${JSON.stringify(title)}${summary}\n---\n\n${body}`;
}

// Preserve portable links in the source and Markdown endpoints.
export function externalLinks(markdown, lang) {
  return markdown.replace(/^\[([^\]<>\n]+)\]\((https:\/\/unstream\.app\/(?:\?tape=demo|developers\/embed\/)?)\)/gm,
    (_, label, href) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${label} <span aria-hidden="true">↗</span><span class="sr-only"> (${unstreamText(lang).newTab})</span></a>`);
}

export function syncPages() {
  mkdirSync(generated, { recursive: true });
  mkdirSync(drawings, { recursive: true });
  const sheets = new Map();
  function emit(name, svg) {
    if (sheets.has(name)) throw new Error('Duplicate drawing number in ' + name);
    sheets.set(name, svg);
  }
  const existing = new Set(readdirSync(generated, { recursive: true }).filter(f => f.endsWith('.md')));
  for (const lang of codes) {
    const prefix = lang === 'en' ? '' : lang + '/';
    if (prefix) {
      const cassette = readFileSync(join(root, 'apps/docs/public/cassette.svg'), 'utf8');
      emit('cassette-' + lang + '.svg', localDrawing(cassette, lang));
    }
    for (const slug of Object.keys(pages)) {
      // The avatar gallery has its own Astro route and shares the public Markdown.
      if (slug === 'founding-contributors') continue;
      const name = prefix + slug + '.md';
      const target = join(generated, name);
      const page = documentPage(slug, lang);
      const output = renderFigures(page, emit, lang);
      if (!existing.delete(name) || readFileSync(target, 'utf8') !== output) {
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, output);
      }
    }
  }
  const previous = new Set(readdirSync(drawings).filter(f => /^(?:fig-\d+(?:-\w+)?|cassette-\w+)\.svg$/.test(f)));
  for (const [name, svg] of sheets) {
    const path = join(drawings, name);
    if (!previous.delete(name) || readFileSync(path, 'utf8') !== svg) writeFileSync(path, svg);
  }
  for (const stale of previous) unlinkSync(join(drawings, stale));
  for (const stale of existing) unlinkSync(join(generated, stale));
}

export const contentWatcher = {
  name: 'dottape-markdown',
  configureServer(server) {
    // Serve only the fixture, never Vite's /@fs/ URL, to the local player.
    server.middlewares.use((request, response, next) => {
      if (request.url !== '/harbour-lights-illustrated.tape') return next();
      response.setHeader('Access-Control-Allow-Origin', 'http://127.0.0.1:4321');
      response.setHeader('Content-Type', 'application/octet-stream');
      response.end(readFileSync(join(root, 'examples/harbour-lights-illustrated/harbour-lights-illustrated.tape')));
    });
    const sources = [...Object.values(pages), ledger, 'docs/figures', 'translations', 'apps/docs/public/cassette.svg'];
    server.watcher.add(sources.map(source => join(root, source)));
    server.watcher.on('change', path => {
      if (relative(root, path).startsWith('translations/') || sources.includes(relative(root, path)) || sources.includes(relative(root, dirname(path)))) syncPages();
    });
  },
};
