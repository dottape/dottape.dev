import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../apps/docs/worker.mjs';

async function request(path, accept, method = 'GET') {
  const headers = accept ? { Accept: accept } : {};
  const calls = [];
  const response = await worker.fetch(new Request('https://dottape.dev' + path, { method, headers }), {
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
