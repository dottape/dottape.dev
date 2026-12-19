import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { handle } from './login.mjs';

const read = file => readFileSync(new URL('../docs/' + file, import.meta.url), 'utf8');
const css = read('src/styles/blueprint.css');
const hub = read('public/favicon.svg');
const origin = 'https://auth.dottape.dev';
const state = 'a'.repeat(43), challenge = 'c'.repeat(43), grant = 'b'.repeat(43);
const login = origin + '/login?state=' + state + '&challenge=' + challenge;
const email = 'reader@example.test';
const ip = '192.0.2.1';
const post = (body, headers = {}, url = login) => new Request(url, {
  method: 'POST', headers: { origin, 'cf-connecting-ip': ip, cookie: 'private=never-forward', ...headers },
  body: new URLSearchParams(body),
});
const run = (request, service = {}) => handle(request, service, css, hub);

test('the official site theme and four languages load without revealing account state', async () => {
  for (const lang of ['en', 'fr', 'it', 'es']) {
    const response = await run(new Request(login, { headers: { 'accept-language': lang + '-XX,en;q=0.5' } }));
    const html = await response.text();
    assert.equal(response.status, 200);
    assert.ok(html.includes('<html lang="' + lang + '">'));
    assert.ok(html.includes(css));
    assert.match(html, /name="email"/);
    assert.doesNotMatch(html, /name="(code|alias)"|password/);
    assert.match(response.headers.get('cache-control'), /no-store/);
    assert.match(response.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    assert.equal(response.headers.get('referrer-policy'), 'strict-origin');
  }
  assert.equal(await (await run(new Request(origin + '/favicon.svg'))).text(), hub);
  assert.equal((await run(new Request(origin + '/?redirect=bad'))).headers.get('location'), 'https://community.dottape.dev/api/identity/start');
});

test('only the issuer receives the normalized email, never the browser cookie or arbitrary headers', async () => {
  let request;
  const response = await run(post({ email: '  READER@example.test ' }), {
    fetch: async req => { request = req; return Response.json({ ok: true }, { headers: { 'set-cookie': 'issuer=private' } }); },
  });
  assert.equal(request.url, 'https://dottape.dev/api/community/code?rfc=0006');
  assert.equal(request.headers.get('origin'), 'https://dottape.dev');
  assert.equal(request.headers.get('cf-connecting-ip'), ip);
  assert.equal(request.headers.get('cookie'), null);
  assert.deepEqual(await request.json(), { email });
  assert.equal(response.headers.get('set-cookie'), null);
  const html = await response.text();
  assert.match(html, /autocomplete="one-time-code"/);
  assert.doesNotMatch(html, /name="alias"/);
});

test('a verified new account gets a name prompt before a one-time POST, returning members skip it', async () => {
  const code = '123456';
  const received = [];
  const service = { hostedVerify: async input => {
    received.push(input);
    return received.length === 1 ? { needsAlias: true } : { code: grant };
  } };
  const page = await run(post({ email, code }), service);
  assert.match(await page.text(), /name="alias"/);
  for (const alias of ['New member', undefined]) {
    const response = await run(post(alias ? { email, code, alias } : { email, code }), service);
    assert.deepEqual(received.at(-1), { email, code, alias, challenge, ip });
    const text = await response.text();
    assert.ok(text.includes('<form action="https://community.dottape.dev/api/identity/callback" method="post"'));
    assert.match(text, new RegExp('name="code" value="' + grant + '"'));
    assert.match(text, new RegExp('name="state" value="' + state + '"'));
    assert.doesNotMatch(text, /name="alias"|reader@example|123456/);
    assert.equal(response.headers.get('location'), null);
    assert.ok(response.headers.get('content-security-policy').includes("'nonce-" + text.match(/<script nonce="([^"]+)"/)[1] + "'"));
  }
});

test('invalid input, cross-origin submissions and oversized forms fail closed before delivery', async () => {
  let calls = 0;
  const service = { fetch() { calls++; }, hostedVerify() { calls++; } };
  for (const request of [
    new Request(login + '&state=' + state), new Request(login + '&next=bad'), new Request(origin + '/login'),
    post({ email }, { origin: 'https://unrelated.test' }), post({ email }, { 'content-type': 'text/plain' }),
    post([['email', email], ['email', email]]), post({ email, extra: 'x'.repeat(4100) }), post({ email, code: 'bad' }),
    post({ email, alias: 'x' }), post({ email, code: '123456', alias: '<script>' }),
  ]) assert.equal((await run(request, service)).ok, false);
  assert.equal(calls, 0);
});

test('failed and rate-limited actions do not request names or leak codes', async () => {
  for (const error of [400, 429, 503]) {
    const response = await run(post({ email, code: '123456' }), { hostedVerify: async () => ({ error }) });
    assert.equal(response.status, error);
    assert.doesNotMatch(await response.text(), /123456|name="alias"|api\/identity\/callback/);
  }
  const limited = await run(post({ email }), { fetch: async () => new Response(null, { status: 429 }) });
  assert.equal(limited.status, 429);
});

test('language choice keeps the flow intact across verification, naming, retry and handoff', async () => {
  const preferred = await run(new Request(login, { headers: { 'accept-language': 'it;q=0,es-MX;q=0.3,fr-CA;q=0.9' } }));
  assert.equal(preferred.headers.get('content-language'), 'fr');
  const html = await preferred.text();
  const service = { fetch: async () => Response.json({ ok: true }), hostedVerify: async ({ alias }) => alias ? { code: grant } : { needsAlias: true } };
  for (const lang of ['en', 'it', 'fr', 'es']) {
    const url = login + '&lang=' + lang;
    assert.ok(html.includes('href="' + url.slice(origin.length).replaceAll('&', '&amp;') + '"'));
    const headers = { 'accept-language': 'de-DE,en' };
    const code = '123456';
    for (const [request, expected] of [
      [new Request(url, { headers }), 'name="email"'],
      [post({ email }, headers, url), 'name="code"'],
      [post({ email, code }, headers, url), 'name="alias"'],
      [post({ email, code, alias: 'Reader' }, headers, url), 'action="https://community.dottape.dev/api/identity/callback"'],
    ]) {
      const response = await run(request, service);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('content-language'), lang);
      const page = await response.text();
      assert.ok(page.includes(expected));
      if (expected.startsWith('action=')) assert.ok(page.includes('name="lang" value="' + lang + '"'));
      assert.ok(page.includes('<html lang="' + lang + '">'));
      if (expected.startsWith('name=') && expected !== 'name="email"') assert.ok(page.includes('&amp;lang=' + lang + '"'));
    }
  }
  for (const suffix of ['&lang=de', '&lang=en&lang=it', '&extra=fr']) {
    assert.equal((await run(new Request(login + suffix))).status, 400);
  }
});
