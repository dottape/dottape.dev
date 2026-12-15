import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../apps/docs/worker.mjs';

async function request(path, accept, method = 'GET', extra = {}, cf) {
  const headers = accept ? { ...extra, Accept: accept } : extra;
  const calls = [];
  const req = new Request('https://dottape.dev' + path, { method, headers });
  if (cf) Object.defineProperty(req, 'cf', { value: cf });
  const response = await worker.fetch(req, {
    ASSETS: {
      async fetch(req) {
        assert.equal(req.method, method);
        const url = new URL(req.url);
        calls.push(url.pathname + url.search);
        return new Response(null, {
          status: url.pathname.includes('missing') ? 404 : 200,
          headers: { Vary: 'Accept-Encoding', ETag: '"asset"' },
        });
      },
    },
  });
  return { calls, response };
}

test('homepage negotiates explicit HTML by saved language then weighted browser preference', async () => {
  for (const [language, cookie, expected] of [
    ['it-IT,it;q=0.9,en;q=0.7', '', 'it'],
    ['de,fr;q=0.4,ES-mx;q=0.8', '', 'es'],
    ['it;q=0,fr;q=0.5,es;q=0.5', 'dottape.language=unknown', 'fr'],
    ['en', 'other=abc; dottape.language=it; more=123', 'it'],
    ['it', 'dottape.language=en', 'en'],
    ['en-US,it;q=0.8', '', 'en'],
    ['de,it;q=0,fr;q=bad', 'otherdottape.language=it', 'en'],
  ]) {
    for (const method of ['GET', 'HEAD']) {
      const { calls, response } = await request('/?from=a%20b', 'text/html, */*;q=0.8', method,
        { 'Accept-Language': language, Cookie: cookie });
      assert.equal(response.status, expected === 'en' ? 200 : 302, language);
      assert.deepEqual(calls, expected === 'en' ? ['/?from=a%20b'] : []);
      assert.equal(response.headers.get('Location'), expected === 'en' ? null : `https://dottape.dev/${expected}/?from=a%20b`);
      assert.match(response.headers.get('Cache-Control'), /no-store/);
      assert.match(response.headers.get('Vary'), /Accept-Language, Cookie, User-Agent/i);
    }
  }
});

test('bot identifiers bypass automatic language selection even with a preference', async () => {
  for (const [agent, cf] of [['Mozilla/5.0', { botManagement: { verifiedBot: true } }],
    ['Mozilla/5.0', { verifiedBotCategory: 'Search Engine Crawler' }],
    ['Googlebot/2.1'], ['bingbot'], ['GPTBot'], ['ChatGPT-User'], ['Claude-User'], ['Perplexity-User'], ['Meta-ExternalAgent']]) {
    const { response } = await request('/', 'text/html', 'GET',
      { 'Accept-Language': 'it', Cookie: 'dottape.language=fr', 'User-Agent': agent }, cf);
    assert.equal(response.status, 200, agent);
  }
});

test('explicit language links, other URLs, non-HTML requests and writes bypass language selection', async () => {
  for (const [path, accept, method = 'GET', target = path] of [
    ['/?lang=en', 'text/html'], ['/?lang=fr', 'text/html'], ['/fr/', 'text/html'], ['/spec/v0.1/', 'text/html'],
    ['/', 'text/html', 'POST'], ['/', '*/*'], ['/', 'text/html;q=0'], ['/', 'application/json'],
    ['/', 'text/markdown, text/html;q=0.8', 'GET', '/markdown/index.md'],
  ]) {
    const { calls } = await request(path, accept, method, { 'Accept-Language': 'it' });
    assert.deepEqual(calls, [target]);
  }
});

test('HTML is the default and respects higher priority and refused Markdown', async () => {
  for (const accept of [undefined, '*/*', 'text/*', 'text/html, */*;q=0.8', 'text/markdown;q=0',
    'text/html, text/markdown;q=0.4', 'text/markdown;q=bad', 'text/markdown; q = 0', 'text/markdown;q=1.5', 'text/markdown-extra']) {
    const { calls, response } = await request('/', accept);
    assert.deepEqual(calls, ['/'], accept);
    assert.match(response.headers.get('Vary'), /Accept-Encoding, Accept/i);
  }
});

test('explicit Markdown negotiates localized static files and preserves headers', async () => {
  for (const [page, asset] of [
    ['/', '/markdown/index.md'], ['/fr/', '/markdown/fr/index.md'],
    ['/it/spec/v0.1/', '/markdown/it/spec/v0.1.md'], ['/es/examples/', '/markdown/es/examples.md'],
    ['/ph/', '/markdown/ph.md'], ['/fr/ph/', '/markdown/fr/ph.md'],
    ['/playground/?example=illustrated', '/markdown/playground.md?example=illustrated'],
  ]) {
    for (const method of ['GET', 'HEAD']) {
      const { calls, response } = await request(page, 'text/html;q=0.5, Text/Markdown; charset=utf-8', method);
      assert.deepEqual(calls, [asset]);
      assert.match(response.headers.get('Vary'), /Accept-Encoding, Accept/i);
      assert.equal(response.headers.get('ETag'), '"asset"');
    }
  }
});

test('pass assets, redirects, unsupported methods and original missing pages through', async () => {
  for (const path of ['/robots.txt', '/markdown/index.md', '/spec/v0.1', '/index/', '/file.tape']) {
    assert.deepEqual((await request(path, 'text/markdown')).calls, [path]);
  }
  assert.deepEqual((await request('/', 'text/markdown', 'POST')).calls, ['/']);
  const { calls, response } = await request('/missing/', 'text/markdown');
  assert.deepEqual(calls, ['/markdown/missing.md', '/missing/']);
  assert.equal(response.status, 404);
});

test('non-production HTML and Markdown are excluded without blocking production', async () => {
  for (const accept of ['text/html', 'text/markdown']) {
    const response = await worker.fetch(new Request('https://preview.example/', { headers: { accept } }),
      { ASSETS: { fetch: () => new Response('body') } });
    assert.match(response.headers.get('X-Robots-Tag'), /noindex/);
    assert.equal((await request('/', accept)).response.headers.get('X-Robots-Tag'), null);
    assert.match((await request('/missing/', accept)).response.headers.get('X-Robots-Tag'), /noindex/);
  }
});
