import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { docDescription } from './src/i18n/descriptions.ts';
import { codes } from './src/i18n/languages.ts';
import { localDrawing } from './artwork.mjs';
import { renderFigures } from './figures.mjs';
import { unstreamText } from './src/i18n/unstream.ts';

// Astro bundles this module into a temporary directory during static rendering.
const root = resolve(process.cwd(), basename(process.cwd()) === 'docs' && basename(dirname(process.cwd())) === 'apps' ? '../..' : '.');
const drawings = join(root, 'apps/docs/public/drawings');
const generated = join(root, 'apps/docs/src/content/docs/generated');

// Only explicitly selected public sources enter the build.
export const pages = {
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
  contributors: 'docs/contributors.md',
  roadmap: 'docs/roadmap.md',
  decisions: 'docs/decisions.md',
  'adr/0001': 'docs/adr/0001-documentation.md',
  'adr/0002': 'docs/adr/0002-packaging.md',
  'adr/0003': 'docs/adr/0003-certificate-network.md',
  'rfc/0001': 'docs/rfc/0001-timing.md',
  'rfc/0002': 'docs/rfc/0002-federation.md',
  'rfc/0003': 'docs/rfc/0003-ownership.md',
  'rfc/0004': 'docs/rfc/0004-package-and-certificate.md',
  'rfc/0005': 'docs/rfc/0005-portable-audio.md',
  'open-questions': 'docs/open-questions.md',
};

export function publicSource(slug, lang) {
  if (!Object.hasOwn(pages, slug) || !codes.includes(lang)) throw new Error('Unknown public document');
  const path = lang === 'en' ? pages[slug] : 'translations/' + lang + '/' + slug + '.md';
  return readFileSync(join(root, path), 'utf8');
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
  if (lang !== 'en') {
    markdown = markdown.replaceAll('](/', '](/' + lang + '/')
      .replaceAll('](https://dottape.dev/spec/v0.1/)', '](/spec/v0.1/?lang=en)');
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
  return markdown.replace(/^\[([^\]\n]+)\]\((https:\/\/unstream\.app\/(?:\?tape=demo|developers\/embed\/))\)$/gm,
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
    const sources = [...Object.values(pages), 'docs/figures', 'translations', 'apps/docs/public/cassette.svg'];
    server.watcher.add(sources.map(source => join(root, source)));
    server.watcher.on('change', path => {
      if (relative(root, path).startsWith('translations/') || sources.includes(relative(root, path)) || sources.includes(relative(root, dirname(path)))) syncPages();
    });
  },
};
