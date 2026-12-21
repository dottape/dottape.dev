import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { inspect, metadataIssues, privateMaterial } from './discoverability/inspect.ts';
import { sitemap as parseSitemap } from './discoverability/policy.ts';
import { codes, localPath } from '../apps/docs/src/i18n/languages.ts';
import { launchText } from '../apps/docs/src/i18n/launch.ts';
import { documentPage, foundingContributors, pages, publicSource } from '../apps/docs/content.mjs';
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
const robots = read(join(dist, 'robots.txt'));
const preview = process.env.DOTTAPE_PREVIEW === '1';
const headers = read(join(dist, '_headers'));
assert.equal(/^[ \t]*X-Robots-Tag:.*\b(?:noindex|none)\b/im.test(headers), preview, 'Unexpected indexing policy in _headers');
if (preview) assert.match(headers, /\/\*\n  X-Robots-Tag: noindex, nofollow/);
const signal = 'Content-Signal: ai-train=yes, search=yes, ai-input=yes';
assert.ok(robots.includes('User-agent: *\n' + signal + '\nAllow: /'));
assert.ok(robots.includes('Sitemap: ' + origin + '/sitemap-index.xml'));
assert.ok(headers.includes('/*\n  ' + signal));
assert.ok(read(join(dist, 'sitemap-index.xml')).includes(origin + '/sitemap-0.xml'));
assert.match(headers, /\/markdown\/\*\s+Content-Type: text\/markdown/);
assert.match(headers, /\/_astro\/\*\.tape\s+Access-Control-Allow-Origin: https:\/\/unstream\.app\s+Content-Type: application\/octet-stream/);
assert.match(agentIndex, /^# DotTape\n\n> /);
for (const slug of ['spec/v0.2', 'spec/v0.1']) {
  assert.equal(read(join(dist, 'markdown/' + slug + '.md')), read(pages[slug]));
}
for (const text of [agentIndex, fullText]) {
  assert.match(text, /The English v0\.2 specification is the current working draft/);
  assert.ok(text.indexOf('/markdown/spec/v0.2.md') < text.indexOf('/markdown/spec/v0.1.md'));
}
for (const name of ['manifest', 'proofs']) {
  const file = name + '.schema.json';
  const source = read(join('spec/v0.2', file));
  assert.equal(read(join(dist, 'schemas/v0.2', file)), source);
  for (const lang of codes) {
    assert.ok(publicSource('spec/v0.2', lang).includes(JSON.parse(source).$id), lang + ' ' + file);
  }
}
assert.throws(() => publicSource('discoverability/assessment', 'en'));
assert.throws(() => publicSource('glossary', '../docs'));
assert.match(html.get('404.html'), /name="robots" content="noindex/);
const pagePaths = [...html.keys()].filter(file => file.endsWith('index.html')).map(file => '/' + file.slice(0, -10));
const consoles = codes.map(lang=>localPath('/nodes/',lang));
for (const path of consoles) {
  assert.match(html.get(path.slice(1)+'index.html'), /name="robots" content="noindex, nofollow"/);
  assert.ok(!sitemap.includes(origin+path));
}
const publicPaths = pagePaths.filter(path=>!consoles.includes(path));
assert.deepEqual(parseSitemap(sitemap, 'urlset').sort(), publicPaths.sort(), 'Sitemap must match the public HTML exactly');
assert.deepEqual(parseSitemap(read(join(dist, 'sitemap-index.xml')), 'sitemapindex'), ['/sitemap-0.xml']);
assert.deepEqual(read(join(dist, '_redirects')).trim().split('\n').sort(),
  pagePaths.filter(path => path !== '/').map(path => path.slice(0, -1) + ' ' + path + ' 301').sort());
const titles = new Set();
const descriptions = new Set();
const documents = new Map([['llms.txt', agentIndex], ['llms-full.txt', fullText]]);

for (const [slug, source] of Object.entries(pages)) {
  if (slug === 'founding-contributors') continue; // Standalone gallery checked below.
  const generated = read(`apps/docs/src/content/docs/generated/${slug}.md`);
  const expected = renderFigures(documentPage(slug, 'en'), (name, svg) => {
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
const archivedDraft = html.get('spec/v0.1/index.html');
const rules = read(pages['spec/v0.1']).match(/DT-\d+/g);
for (const rule of new Set(rules)) assert.ok(archivedDraft.includes(rule), rule);
for (const token of ['minimal.json', 'at-capacity.json', 'side-overflow.json', 'SIDE_CAPACITY_EXCEEDED']) {
  assert.ok(html.get('examples/index.html').includes(token), token);
}

for (const lang of ['en', 'it', 'fr', 'es']) {
  const prefix = lang === 'en' ? '' : lang + '/';
  const home = html.get(prefix + 'index.html');
  const guide = `href="/${prefix}community/"`;
  const proposal = `href="/${prefix}rfc/0006/"`;
  const comment = 'href="https://community.dottape.dev/p/6"';
  for (const route of ['', 'playground/']) {
    const header = html.get(prefix + route + 'index.html').match(/<header\b[^>]*>[\s\S]*?<\/header>/)?.[0];
    assert.ok(header?.includes(`href="/${prefix}spec/v0.2/"`) && !header.includes('spec/v0.1/'), route + lang);
    assert.ok(header?.includes(guide), `Missing Community navigation on ${prefix}${route}`);
  }
  // The horizontal workbench would push the introduction underneath the drawing.
  const hero = home.match(/<section class="hero dt-spread"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(hero && !hero.includes('dt-workbench'), 'Unexpected home workbench layout: ' + lang);
  assert.ok(home.indexOf('id="index"') > home.indexOf('id="headline"') && home.indexOf('id="index"') < home.indexOf('id="community"'), lang);
  assert.ok(home.includes('href="#claim"') && home.includes('id="claim-username"'), lang);
  const index = home.slice(home.indexOf('id="index"'), home.indexOf('class="chapters"'));
  for (const link of ['spec/v0.2', 'open-questions']) assert.ok(index.includes(`href="/${prefix}${link}/"`), lang);
  assert.ok(!index.includes('v0.1'), lang);
  const community = home.match(/<section id="community"[^>]*>[\s\S]*?<\/section>/)?.[0];
  for (const link of [guide, proposal, comment]) {
    assert.ok(community?.includes(link), `Missing home community link on ${lang}: ${link}`);
  }
  assert.ok(home.includes('/unstream-wordmark.png'), prefix);
  assert.ok(home.includes('href="https://unstream.app/?tape=demo"'), prefix);
  for (const slug of ['', 'examples/', 'playground/', 'ph/']) {
    const file = prefix + slug + 'index.html';
    const frames = html.get(file).match(/<iframe data-unstream [^>]+>/g);
    assert.equal(frames?.length, 1, file);
    const frame = frames[0];
    const attribute = slug === 'playground/' ? 'data-player-url' : 'src';
    const url = new URL(frame.match(new RegExp(attribute + '="([^"]+)"'))[1].replaceAll('&amp;', '&'));
    assert.equal(url.origin + url.pathname, 'https://unstream.app/embed/v1/', file);
    assert.equal(url.searchParams.get('lang'), lang, file);
    assert.equal(url.searchParams.get('skin'), 'blueprint');
    assert.equal(url.searchParams.get('theme'), 'auto');
    assert.match(frame, /title="[^"]+"/);
    assert.match(frame, /referrerpolicy="no-referrer"/);
    if (slug === 'examples/') {
      assert.equal(url.searchParams.get('src'), origin + illustrated[1]);
      assert.equal(url.searchParams.has('tape'), false);
      assert.match(frame, /height="360"/);
    } else {
      assert.equal(url.searchParams.get('tape'), 'demo');
      assert.match(frame, /height="480"/);
    }
    if (!slug) assert.match(frame, /loading="lazy"/);
    if (slug === 'playground/') assert.doesNotMatch(frame, / src=/);
  }
  for (const slug of ['artists', 'curators', 'listeners']) {
    assert.ok(home.includes(`href="/${prefix}${slug}/"`), `Missing ${slug} link on ${lang} home`);
  }
  for (const slug of ['', 'playground', 'ph', 'examples', ...Object.keys(pages)]) {
    const file = prefix + (slug ? slug + '/' : '') + 'index.html';
    const page = html.get(file);
    assert.ok(page, file);
    const route = '/' + file.slice(0, -10);
    const embeds = [...page.matchAll(/data-widget-url="([^"]+)"/g)];
    const isRFC = /^rfc\/\d{4}$/.test(slug);
    assert.equal(embeds.length, !slug || isRFC || slug === 'community' ? 1 : 0, file + ' widget scope');
    if (embeds.length) {
      const widget = new URL(embeds[0][1].replaceAll('&amp;', '&'));
      assert.equal(widget.origin + widget.pathname, 'https://community.dottape.dev/widget');
      assert.deepEqual(Object.fromEntries(widget.searchParams), {
        inline:'true', lang, ...(slug === 'community' ? {} : {post:slug ? String(Number(slug.slice(4))) : '6'}),
      });
    }
    if (slug === 'community') assert.ok(page.includes(proposal) && page.includes(comment), file);
    if (/^rfc\/\d{4}$/.test(slug)) {
      const intro = page.slice(page.indexOf('id="discussion"'), page.indexOf('data-widget-url='));
      assert.ok(intro.includes('id="discussion-title"') && intro.includes('<svg'), file + ' public discussion panel');
      for (const token of ['id="discussion"', `data-rfc="${slug.slice(4)}"`]) {
        assert.ok(page.includes(token), file + ' ' + token);
      }
      assert.ok(intro.includes(`href="https://community.dottape.dev/p/${Number(slug.slice(4))}"`), file + ' Openheard thread');
      assert.ok(!page.includes('id="poll"') && !page.includes('id="thread"'), file + ' legacy poll');
      assert.doesNotMatch(page, /id="(?:local-reply|copy-reply|manual-copy)"|data-prompt/, file + ' duplicate reply form');
      assert.ok(intro.includes(`href="/${prefix}privacy/"`), file + ' privacy before widget');
    }
    const info = inspect(page, route);
    assert.deepEqual(metadataIssues(info, route, preview ? 'preview' : 'production'), [], file);
    assert.equal(page.match(/<h1\b/g)?.length, 1, file);
    assert.equal(page.match(/<head>[\s\S]*?<\/head>/)?.[0].match(/<title>/g)?.length, 1, file);
    assert.equal(page.match(/<meta name="description"/g)?.length, 1, file);
    assert.equal(page.match(/<meta name="robots"/g)?.length, 1, file);
    assert.ok(!titles.has(info.title) && !descriptions.has(info.description), 'Duplicate metadata in ' + file);
    titles.add(info.title);
    descriptions.add(info.description);
    assert.ok(info.social && info.image.startsWith(origin + '/') && existsSync(join(dist, new URL(info.image).pathname)), file);
    assert.ok(info.structured && !privateMaterial(page), file);
    const graph = JSON.parse(page.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph'];
    const node = type => graph.find(item => item['@type'] === type);
    assert.equal(node('WebPage').url, origin + route);
    assert.equal(node('WebPage').inLanguage, lang);
    assert.equal(node('WebPage').description, info.description);
    assert.equal(node('WebPage').isPartOf['@id'], node('WebSite')['@id']);
    assert.equal(node('WebPage').about['@id'], origin + '/#format');
    assert.equal(new Set(graph.map(item => item['@id'])).size, graph.length);
    assert.equal(page.match(/<link rel="alternate" hreflang=/g)?.length, codes.length + 1, file);
    for (const code of [...codes, 'x-default']) {
      const expected = origin + localPath(route, code === 'x-default' ? 'en' : code);
      assert.ok(page.includes('hreflang="' + code + '" href="' + expected + '"'), file);
    }
    if (slug === 'spec/v0.2' || slug === 'spec/v0.1') {
      const article = node('TechArticle');
      assert.equal(article.version, slug.slice('spec/v'.length));
      assert.equal(article.creativeWorkStatus, slug === 'spec/v0.2' ? 'Draft' : 'Superseded');
      assert.equal(article['@id'], origin + route + '#specification');
      if (prefix) {
        assert.equal(article.translationOfWork['@id'], origin + '/' + slug + '/#specification');
        assert.ok(page.includes('/' + slug + '/?lang=en'), 'Missing English source link in ' + file);
      }
    }
    if (slug === 'spec/v0.1') {
      for (const id of new Set(rules)) assert.ok(info.ids.has(id), file + '#' + id);
    }
    if (slug === 'glossary') {
      const terms = node('DefinedTermSet').hasDefinedTerm;
      assert.equal(terms.length, publicSource(slug, lang).match(/^- \*\*/gm).length);
      assert.equal(new Set(terms.map(term => term['@id'])).size, terms.length);
      for (const term of terms) {
        const id = new URL(term['@id']).hash.slice(1);
        assert.ok(info.ids.has(id) && html.get('glossary/index.html').includes('id="' + id + '"'), file);
      }
    }
    assert.ok(page.includes('href="/llms.txt"'), file);
    assert.ok(page.includes(`<html lang="${lang}"`), file);
    assert.ok(page.includes('data-language') && page.includes('<starlight-theme-select'), file);
    assert.ok(page.includes(`href="/${prefix}playground/"`), file);
    assert.ok(sitemap.includes(`<loc>${origin}/${file.replace(/index\.html$/, '')}</loc>`), file);
    const footer = page.match(/<footer class="site-footer"[^>]*>([\s\S]*?)<\/footer>/)?.[1];
    assert.ok(footer, 'Missing footer in ' + file);
    const developers = 'https://developers.dottape.dev/' + prefix;
    for (const href of [developers, `/${prefix}roadmap/`, `/${prefix}changelog/`]) {
      assert.ok(footer.includes(`href="${href}"`), file + ' missing ' + href);
    }
    const phUrl = 'https://www.producthunt.com/products/dottape';
    assert.equal(footer.includes(`href="${phUrl}"`), slug !== 'ph', file + ' Product Hunt footer');
    assert.doesNotMatch(page, /api\.producthunt\.com|maker-invite/);
    for (const token of ['Made with love for music', `href="/${prefix}contributors/"`,
      `href="/${prefix}governance/"`, `href="/${prefix}privacy/"`, 'href="https://github.com/dottape/dottape.dev"',
      'href="https://www.facebook.com/dottapedev/"', 'aria-label="Facebook"',
      'href="https://www.instagram.com/dottapedev/"', 'aria-label="Instagram"',
      'href="https://x.com/dottapedev"', 'aria-label="X"',
      'href="https://bsky.app/profile/dottape.bsky.social"', 'aria-label="Bluesky"']) {
      assert.ok(footer.includes(token), `${file} footer missing ${token}`);
    }
    const path = `markdown/${prefix}${slug || 'index'}.md`;
    assert.ok(page.includes(`type="text/markdown" href="/${path}"`), file);
    const markdown = read(join(dist, path));
    if (['', 'roadmap', 'changelog'].includes(slug)) {
      assert.ok(markdown.includes(developers), path + ' developer portal');
      assert.ok(page.split('<footer class="site-footer"')[0].includes(developers), file + ' developer portal');
    }
    if (slug === '' || slug === 'playground' || slug === 'ph') {
      assert.ok(markdown.includes(`[${launchText(lang).productHunt}](${phUrl})`), path);
    }
    if (slug.startsWith('rfc/')) {
      assert.ok(markdown.includes(`(https://community.dottape.dev/p/${Number(slug.slice(4))})`), path + ' Openheard thread');
    }
    if (slug === 'privacy') {
      for (const token of ['Walter Franchetti', 'https://wa.lter.it/', 'Openheard', 'Cloudflare', 'GitHub']) {
        assert.ok(markdown.includes(token) && page.includes(token), path + ' ' + token);
      }
    }
    documents.set(path, markdown);
    assert.match(markdown, /^# .+\n\n/, path);
    if (!prefix) {
      assert.ok(agentIndex.includes(`](${origin}/${path})`), path);
      assert.ok(fullText.includes(markdown.trimEnd()), path);
    }
    if (slug in pages) {
      const source = read(prefix ? `translations/${prefix}${slug}.md` : pages[slug]);
      assert.equal(markdown.split('\n')[0], source.split('\n')[0], path);
    } else if (slug === 'ph') {
      const t = launchText(lang);
      assert.ok(info.ids.has('demo') && info.hrefs.includes('#demo'), file);
      assert.equal(info.title, t.title, file);
      assert.equal(info.description, t.description, file);
      assert.equal(node('WebPage').mainEntity['@id'], origin + '/#format');
      assert.ok(markdown.startsWith('# ' + t.headline + '\n\n' + t.intro), path);
      assert.ok(info.ids.has('claim') && markdown.includes('](' + origin + route + '#claim)'), path);
      for (const href of [
        'https://www.producthunt.com/products/dottape',
        `https://studio.dottape.dev/${prefix}`, `https://unstream.app/?tape=demo`,
        `/${prefix}community/`, `/${prefix}spec/v0.2/`, 'https://community.dottape.dev/roadmap?board=dottape',
        'https://community.dottape.dev/?board=ideas', 'https://community.dottape.dev/?board=showcase',
      ]) {
        assert.ok(info.hrefs.includes(href), file + ' missing ' + href);
        assert.ok(markdown.includes('](' + new URL(href, origin) + ')'), path + ' missing ' + href);
      }
    } else if (slug === 'examples') {
      assert.doesNotMatch(markdown, /^import |<Code |<Unstream |<a href=|\bundefined\b/m, path);
      const blocks = [...markdown.matchAll(/```json\n([\s\S]*?)\n```/g)];
      assert.equal(blocks.length, 7, path);
      for (const [, json] of blocks) JSON.parse(json);
      for (const url of [download[1], illustrated[1]]) assert.ok(markdown.includes(origin + url), path);
    } else {
      assert.ok(markdown.includes(`](${origin}/${prefix}spec/v0.2/)`), path);
      if (!slug) assert.ok(markdown.includes(`](${origin}/${prefix}open-questions/)`), path);
    }
    if (slug === 'founding-contributors') {
      for (const { number, name, badge } of foundingContributors(lang).entries) {
        assert.ok(info.ids.has('credit-' + number) && page.includes(`popovertarget="credit-${number}"`), file);
        assert.ok(page.includes(name) && page.includes(badge) && markdown.includes(badge), file);
        assert.ok(page.includes(`src="/avatars/${number}.jpg"`) && existsSync(join(dist, 'avatars', number + '.jpg')), file);
      }
    } else if (slug && slug !== 'playground' && slug !== 'ph') {
      const entry = slug === 'examples' ? `apps/docs/src/content/docs/${prefix}examples.mdx`
        : `apps/docs/src/content/docs/generated/${prefix}${slug}.md`;
      assert.ok(existsSync(entry), 'Missing translation: ' + entry);
    }
  }
  const owners = {
    13: 'rfc/0002', 14: 'governance', 15: 'rfc/0003', 16: 'rfc/0013',
    17: 'rfc/0014', 18: 'rfc/0015', 19: 'rfc/0016', 20: 'roadmap', 21: 'community',
  };
  for (let rfc = 1; rfc <= 18; rfc++) owners[21 + rfc] = 'rfc/' + String(rfc).padStart(4, '0');
  owners[40] = 'rfc/0002';
  owners[41] = 'open-analytics';
  for (let figure = 2; figure <= 41; figure++) {
    const filename = 'fig-' + String(figure).padStart(2, '0') + (prefix ? '-' + lang : '') + '.svg';
    assert.ok(existsSync(join(dist, 'drawings', filename)), filename);
    if (figure >= 10 && figure <= 12) assert.ok(home.includes('/drawings/' + filename), filename);
    if (owners[figure]) {
      const owner = owners[figure];
      assert.ok(html.get(prefix + owner + '/index.html').includes('/drawings/' + filename), filename);
      const drawing = read(join(dist, 'drawings', filename));
      assert.match(drawing, /<title[^>]*>[^<]+<\/title>/);
      assert.match(drawing, /<desc[^>]*>[^<]+<\/desc>/);
      assert.doesNotMatch(drawing, /@import|<script|<foreignObject|href="https?:/i, filename);
    }
  }
  const spec = html.get(prefix + 'spec/v0.1/index.html');
  if (prefix) assert.ok(agentIndex.includes(`/markdown/${prefix}spec/v0.2.md`), lang);
  for (const rule of new Set(rules)) assert.ok(spec.includes(rule), lang + ' ' + rule);
}

// Never publish internal project notes or silently introduce broken links.
const actual = readdirSync(join(dist, 'markdown'), { recursive: true })
  .filter(file => file.endsWith('.md')).map(file => 'markdown/' + file);
assert.deepEqual(actual.sort(), [...documents.keys()].filter(file => file.endsWith('.md')).sort());
for (const [file, markdown] of documents) {
  assert.ok(!privateMaterial(markdown), file);
  for (const [, href] of markdown.matchAll(/\]\(([^\s)]+)/g)) {
    const url = new URL(href);
    if (url.origin !== origin) continue;
    const target = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
    assert.ok(existsSync(join(dist, target)), `${file} links to missing ${href}`);
  }
}

assert.equal(titles.size, publicPaths.length, 'Unexpected HTML route');
for (const file of readdirSync(dist, { recursive: true })) {
  assert.ok(!privateMaterial(file), 'Private path in build');
  if (file.endsWith('.md') || file.endsWith('.txt')) {
    assert.ok(documents.has(file) || file === 'robots.txt', 'Unregistered text resource ' + file);
  }
}
let count = 0;
for (const [file, page] of html) {
  for (const [link] of page.matchAll(/<a\b[^>]*href="https:\/\/unstream\.app\/[^>]+>/g)) {
    assert.match(link, /target="_blank"/, file);
    assert.match(link, /rel="noopener noreferrer"/, file);
  }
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
