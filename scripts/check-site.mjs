import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pages, renderPage } from '../apps/docs/content.mjs';
import { renderFigures } from '../apps/docs/figures.mjs';

const dist = 'apps/docs/dist';
const read = file => readFileSync(file, 'utf8');
const origin = 'https://dottape.dev';
const html = new Map(readdirSync(dist, { recursive: true })
  .filter(file => file.endsWith('.html'))
  .map(file => [file, read(join(dist, file))]));
const agentIndex = read(join(dist, 'llms.txt'));
const fullText = read(join(dist, 'llms-full.txt'));
const sitemap = read(join(dist, 'sitemap-0.xml'));
assert.ok(read(join(dist, 'robots.txt')).includes('Sitemap: ' + origin + '/sitemap-index.xml'));
assert.ok(read(join(dist, 'sitemap-index.xml')).includes(origin + '/sitemap-0.xml'));
assert.match(read(join(dist, '_headers')), /\/markdown\/\*\s+Content-Type: text\/markdown/);
assert.match(agentIndex, /^# DotTape\n\n> /);
assert.equal(read(join(dist, 'markdown/spec/v0.1.md')), read(pages['spec/v0.1']));
const documents = new Map([['llms.txt', agentIndex], ['llms-full.txt', fullText]]);

for (const [slug, source] of Object.entries(pages)) {
  const generated = read(`apps/docs/src/content/docs/generated/${slug}.md`);
  const expected = renderFigures(renderPage(read(source)), (name, svg) => {
    assert.equal(read(join(dist, 'drawings', name)), svg, name);
    assert.doesNotMatch(svg, /@import|<script|<foreignObject|href="https?:/i, name);
    assert.ok(html.get(slug + '/index.html').includes('/drawings/' + name), name);
  });
  assert.equal(generated, expected, source);
  assert.ok(html.has(`${slug}/index.html`), slug);
}
assert.ok(html.has('404.html'));
assert.ok(html.has('index.html'));
const download = html.get('examples/index.html').match(/href="([^"]+\.tape)"[^>]*download=/);
assert.ok(download, 'Missing .tape download');
assert.deepEqual(readFileSync(join(dist, download[1])), readFileSync('examples/harbour-lights/harbour-lights.tape'));
const playground = html.get('playground/index.html');
assert.ok(playground, 'Missing Playground');
assert.ok(html.get('index.html').includes('href="/playground/"'));
assert.ok(playground.includes('href="' + download[1] + '"'), 'Playground must load the reference file');
assert.match(playground, /<details id="preview"[^>]*>/);
assert.doesNotMatch(playground, /<details id="preview"[^>]* open/);
const illustrated = playground.match(/href="([^"]+\.tape)"[^>]*download="harbour-lights-illustrated.tape"/);
assert.ok(illustrated, 'Missing illustrated .tape download');
assert.deepEqual(readFileSync(join(dist, illustrated[1])), readFileSync('examples/harbour-lights-illustrated/harbour-lights-illustrated.tape'));
assert.ok(html.get('examples/index.html').includes(illustrated[1]));
assert.ok(html.get('manifesto/index.html').includes('/playground/?example=illustrated'));
const draft = html.get('spec/v0.1/index.html');
const rules = read(pages['spec/v0.1']).match(/DT-\d+/g);
for (const rule of new Set(rules)) assert.ok(draft.includes(rule), rule);
for (const token of ['minimal.json', 'at-capacity.json', 'side-overflow.json', 'SIDE_CAPACITY_EXCEEDED']) {
  assert.ok(html.get('examples/index.html').includes(token), token);
}

for (const lang of ['en', 'it', 'fr', 'es']) {
  const prefix = lang === 'en' ? '' : lang + '/';
  const home = html.get(prefix + 'index.html');
  for (const slug of ['artists', 'curators', 'listeners']) {
    assert.ok(home.includes(`href="/${prefix}${slug}/"`), `Missing ${slug} link on ${lang} home`);
  }
  for (const slug of ['', 'playground', 'examples', ...Object.keys(pages)]) {
    const file = prefix + (slug ? slug + '/' : '') + 'index.html';
    const page = html.get(file);
    assert.ok(page, file);
    assert.ok(page.includes('href="/llms.txt"'), file);
    assert.ok(page.includes(`<html lang="${lang}"`), file);
    assert.ok(page.includes('data-language') && page.includes('<starlight-theme-select'), file);
    assert.ok(page.includes(`href="/${prefix}playground/"`), file);
    assert.ok(sitemap.includes(`<loc>${origin}/${file.replace(/index\.html$/, '')}</loc>`), file);
    const footer = page.match(/<footer class="site-footer"[^>]*>([\s\S]*?)<\/footer>/)?.[1];
    assert.ok(footer, 'Missing footer in ' + file);
    for (const token of ['Made with love for music', `href="/${prefix}contributors/"`,
      `href="/${prefix}governance/"`, 'href="https://github.com/dottape/dottape.dev"']) {
      assert.ok(footer.includes(token), `${file} footer missing ${token}`);
    }
    if (slug in pages) {
      const path = `markdown/${prefix}${slug}.md`;
      assert.ok(page.includes(`type="text/markdown" href="/${path}"`), file);
      const markdown = read(join(dist, path));
      const source = read(prefix ? `translations/${prefix}${slug}.md` : pages[slug]);
      assert.equal(markdown.split('\n')[0], source.split('\n')[0], path);
      if (!prefix) {
        assert.ok(agentIndex.includes(`](${origin}/${path})`), path);
        assert.ok(fullText.includes(markdown.trimEnd()), path);
      }
      documents.set(path, markdown);
    }
    if (slug && slug !== 'playground') {
      const entry = slug === 'examples' ? `apps/docs/src/content/docs/${prefix}examples.mdx`
        : `apps/docs/src/content/docs/generated/${prefix}${slug}.md`;
      assert.ok(existsSync(entry), 'Missing translation: ' + entry);
    }
  }
  for (let figure = 2; figure <= 12; figure++) {
    const filename = 'fig-' + String(figure).padStart(2, '0') + (prefix ? '-' + lang : '') + '.svg';
    assert.ok(existsSync(join(dist, 'drawings', filename)), filename);
    if (figure >= 10) assert.ok(home.includes('/drawings/' + filename), filename);
  }
  const spec = html.get(prefix + 'spec/v0.1/index.html');
  if (prefix) assert.ok(spec.includes('/spec/v0.1/?lang=en'), 'Missing English source link in ' + lang);
  for (const rule of new Set(rules)) assert.ok(spec.includes(rule), lang + ' ' + rule);
}

// Never publish internal project notes or silently introduce broken links.
const actual = readdirSync(join(dist, 'markdown'), { recursive: true })
  .filter(file => file.endsWith('.md')).map(file => 'markdown/' + file);
assert.deepEqual(actual.sort(), [...documents.keys()].filter(file => file.endsWith('.md')).sort());
for (const [file, markdown] of documents) {
  for (const [, href] of markdown.matchAll(/\]\(([^\s)]+)/g)) {
    const url = new URL(href);
    if (url.origin !== origin) continue;
    const target = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
    assert.ok(existsSync(join(dist, target)), `${file} links to missing ${href}`);
  }
}

let count = 0;
for (const [file, page] of html) {
  assert.doesNotMatch(page, /<a\b[^>]*\bhref="[^"]*\.svg(?:[?#][^"]*)?"/i, file);
  const base = new URL(file.replace(/index\.html$/, ''), origin);
  for (const [, href] of page.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const url = new URL(href, base);
    if (url.origin !== origin) continue;
    const target = decodeURIComponent(url.pathname.slice(1)) + (url.pathname.endsWith('/') ? 'index.html' : '');
    assert.ok(existsSync(join(dist, target)), `${file} links to missing ${href}`);
    if (url.hash && html.has(target)) {
      const id = decodeURIComponent(url.hash.slice(1));
      assert.ok(html.get(target).includes(`id="${id}"`), `${file} links to missing anchor ${href}`);
    }
    count++;
  }
}
console.log(`Verified ${html.size} HTML files, ${documents.size} agent resources and ${count} local references.`);
