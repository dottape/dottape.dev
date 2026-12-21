import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { canonical, configure, draft, sample } from './discoverability/config.ts';
import { challenge, client } from './discoverability/http.ts';
import { audit } from './discoverability/index.ts';
import { brokenLinks, inspect, metadataIssues, privateMaterial, structuredData } from './discoverability/inspect.ts';
import { robots, sitemap } from './discoverability/policy.ts';

const config = configure(['--mode', 'local']);
const xml = (kind, urls) => {
  const name = kind === 'sitemapindex' ? 'sitemap' : 'url';
  return `<${kind} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
    urls.map(url => `<${name}><loc>${url}</loc></${name}>`).join('') + `</${kind}>`;
};
const page = path => `<html lang=en><head><title>DotTape ${path}</title>
  <meta content="A description of ${path}" name='description'>
  <link href="${canonical + path}" rel="canonical">
  <link href="/markdown/spec/v0.2.md" type="text/markdown" rel="alternate">
  <script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage', '@id': canonical + path + '#page', url: canonical + path }],
  })}</script>
  </head><body><main><h1>Digital cassettes</h1>
  <p id="draft">DotTape is a draft open cassette format with two finite sides.</p>
  <a href="/spec/v0.2/#draft">Specification</a></main></body></html>`;

async function fixture(t, respond) {
  const server = createServer(respond);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  return { ...config, origin: 'http://127.0.0.1:' + server.address().port, interval: 0 };
}

test('modes reject arbitrary production, non-loopback local and secret-bearing URLs', () => {
  assert.equal(configure(['--mode', 'production']).origin, canonical);
  assert.throws(() => configure(['--mode', 'production', '--base-url', 'https://preview.invalid']));
  assert.throws(() => configure(['--mode', 'preview']));
  assert.throws(() => configure(['--base-url', canonical]));
  for (const url of ['https://x:y@preview.invalid', 'https://preview.invalid/?token=test', canonical]) {
    assert.throws(() => configure(['--mode', 'preview', '--base-url', url]));
  }
});

test('robots groups merge, select the longest path and prefer Allow on equal matches', () => {
  const rules = robots(`User-agent: *
Disallow: / # no public access
Allow: /examples/
User-agent: OAI-SearchBot
User-agent: Bingbot
Disallow: /spec/*
Allow: /spec/v0.2/$
User-agent: OAI-SearchBot
Allow: /spec/v0.2/allowed
Disallow: /spec/v0.2/allowed`);
  assert.equal(rules.allows('GPTBot', draft), false);
  assert.equal(rules.allows('GPTBot', '/examples/'), true);
  assert.equal(rules.allows('oai-searchbot', draft), true);
  assert.equal(rules.allows('bingbot', draft + 'child'), false);
  assert.equal(rules.allows('oai-searchbot', draft + 'allowed'), true);
  assert.equal(rules.allows('bingbot', '/'), true);
});

test('sitemaps reject malformed entries, duplicates, redirects, wrong origins and extra payloads', () => {
  const valid = xml('urlset', [canonical + draft]);
  assert.deepEqual(sitemap(valid, 'urlset'), [draft]);
  for (const bad of [valid.replace('</url>', ''), valid + '<bad>', valid.replace('<loc>', '<oops>'),
    xml('urlset', [canonical + draft, canonical + draft]), xml('urlset', [canonical + '/spec/v0.2']),
    xml('urlset', ['https://example.invalid/']), xml('urlset', [canonical + '/?token=secret'])]) {
    assert.deepEqual(sitemap(bad, 'urlset'), []);
  }
});

test('static HTML catches missing main, production noindex and wrong canonical but supports private previews', () => {
  const html = page('/');
  assert.deepEqual(metadataIssues(inspect(html, '/'), '/', 'production'), []);
  const noindex = inspect(html.replace('</head>', '<meta name="robots" content="noindex"></head>'), '/');
  assert.deepEqual(metadataIssues(noindex, '/', 'production'), ['noindex']);
  assert.deepEqual(metadataIssues(noindex, '/', 'preview'), []);
  assert.deepEqual(metadataIssues(inspect(html, '/'), '/', 'production', 'googlebot: none'), ['noindex']);
  assert.ok(metadataIssues(inspect(html, '/'), '/', 'preview').length);
  assert.ok(metadataIssues(inspect(html, draft), draft, 'production').includes('Incorrect or duplicate canonical'));
  assert.equal(inspect(html.replace(/<main>.*<\/main>/s, '<script><main><h1>Title</h1>Fake visible content here that looks real</main></script>'), '/').main, false);
  assert.ok(structuredData(html, canonical + '/'));
  assert.ok(!structuredData(html.replace('"@context"', 'oops'), canonical + '/'));
  assert.ok(privateMaterial('Private /Users/example/path'));
});

test('broken routes and unknown fragments count, external links are never probed', () => {
  const listed = new Set(['/', draft]);
  const pages = new Map([['/', inspect(page('/'), '/')], [draft, inspect(page(draft), draft)]]);
  assert.equal(brokenLinks(pages, listed), 0);
  pages.get('/').hrefs.push('/open-finance.csv');
  assert.equal(brokenLinks(pages, listed), 1);
  listed.add('/open-finance.csv');
  assert.equal(brokenLinks(pages, listed), 0);
  pages.get('/').hrefs.push('/missing', draft + '#absent', 'https://other.invalid/example/');
  assert.equal(brokenLinks(pages, listed), 2);
});

test('HTTP evidence stops redirect loops, challenges, cross-origin and sensitive redirects', async t => {
  const settings = await fixture(t, (req, res) => {
    if (req.url === '/challenge') return res.writeHead(403, { 'cf-mitigated': 'challenge' }).end('Check');
    const location = ({ '/loop': '/next', '/next': '/loop', '/other': 'https://external.invalid/' })[req.url] ?? '/?token=redacted';
    res.writeHead(302, { location, 'Set-Cookie': 'session=redacted', 'CF-Ray': 'fixture' }).end();
  });
  const requests = [];
  const get = client(settings, requests);
  assert.equal((await get('/loop')).log.attempts.length, 2);
  assert.equal((await get('/other')).log.result, 'FAIL');
  assert.equal((await get('/secret')).log.result, 'FAIL');
  assert.equal((await get('/challenge')).log.result, 'BLOCKED');
  assert.match(JSON.stringify(requests), /fixture/);
  assert.doesNotMatch(JSON.stringify(requests), /token=|redacted|session=|external\.invalid/);
  assert.equal(challenge(new Headers(), '<title>Just a moment...</title>'), true);
  assert.equal(challenge(new Headers(), '<main>Real content</main><script src="/cdn-cgi/challenge-platform"></script>'), false);
});

test('offline audit validates static HTML and reports blocking regressions', async t => {
  let broken = false;
  let vary = 'Accept';
  const settings = await fixture(t, (req, res) => {
    const path = req.url;
    const respond = (mime, content) => res.writeHead(200, { 'Content-Type': mime, Vary: vary }).end(content);
    if (path === '/robots.txt') return respond('text/plain',
      'User-agent: *\n' + (broken ? 'Disallow: /' : 'Allow: /') + '\nSitemap: ' + canonical + '/sitemap-index.xml');
    if (path === '/sitemap-index.xml') return respond('application/xml', xml('sitemapindex', [canonical + '/sitemap-0.xml']));
    if (path === '/sitemap-0.xml') return respond('application/xml', xml('urlset', sample.map(p => canonical + p)));
    if (path === draft.slice(0, -1)) return res.writeHead(308, { location: draft }).end();
    if (path.startsWith('/llms')) return respond('text/plain', '# DotTape\n' + canonical + '/markdown/spec/v0.2.md');
    if (path.endsWith('.md') || req.headers.accept === 'text/markdown') return respond('text/markdown', '# DotTape v0.2 — Working draft\n\nportable-alpha1');
    if (/^\/(?:it\/|fr\/|es\/)?nodes\/$/.test(path)) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', broken ? 'public' : 'private, no-store');
      return respond('text/html', page(path).replace('<head>', '<head><meta name="robots" content="noindex">')
        .replace('lang=en', 'lang=' + (path.split('/').length === 4 ? path.split('/')[1] : 'en'))
        .replace('<main>', '<main><form id="request-code"></form>'));
    }
    if (!sample.includes(path)) return broken ? respond('text/html', page('/')) : res.writeHead(404).end();
    if (broken && path === draft) return respond('text/html', '<html>AGENTS.md</html>');
    respond('text/html', page(path).replace('</main>', '<a href="/it/nodes/">Apply</a></main>'));
  });
  const good = await audit(settings);
  assert.ok(good.data.checks.some(c => c.name === 'Private node consoles' && c.status === 'PASS'));
  assert.equal(good.failed(), false);
  assert.ok(good.data.checks.some(c => c.name === 'HTML / Markdown / HTML' && c.status === 'PASS'));
  assert.match(good.data.checks.find(c => c.name === 'Social previews').detail, /Check .*\/spec\/v0\.2\//);
  assert.ok(good.data.checks.some(c => c.name === 'Simulated GPTBot' && c.status === 'PASS'));
  assert.ok(good.data.checks.some(c => c.name === 'AI retrieval' && c.status === 'NOT RUN'));
  vary = 'Accept-Encoding';
  const noVariant = await audit(settings);
  assert.ok(noVariant.data.checks.some(c => c.name === 'HTML / Markdown / HTML' && c.status === 'WARNING'));
  broken = true;
  const bad = await audit(settings);
  assert.equal(bad.failed(), true);
  for (const name of ['Missing page', 'robots.txt policy', 'Static HTML and metadata', 'Private material markers', 'Private node consoles', 'Internal routes and fragments']) {
    assert.ok(bad.data.checks.some(c => c.name === name && c.status === 'FAIL'), name);
  }
  assert.ok(bad.data.checks.some(c => c.name === 'Simulated GPTBot' && c.status === 'NOT RUN'));
});

test('HTML is parsed once and inert markup does not contribute metadata or visible content', () => {
  const html = '<html lang="en"><head><title>A &amp;lt; B</title>' +
    '<script data-code=">">const x = "<meta name=description content=fake>"</script >' +
    '<meta name="description" content="a &amp;quot; b"></head><body>' +
    '<template><a href="/hidden">Hidden</a></template><main><h1>Title</h1>' +
    '<a href="/real?a=1&amp;b=2">Visible</a></main></body></html>';
  const doc = inspect(html, '/');
  assert.equal(doc.title, 'A &lt; B');
  assert.equal(doc.description, 'a &quot; b');
  assert.deepEqual(doc.hrefs, ['/real?a=1&b=2']);
});
