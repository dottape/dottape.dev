import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import gateway from '../apps/api/public.mjs';

test('the public Studio preview has no production target, private bindings or server dependencies', () => {
  const root = new URL('../apps/studio/', import.meta.url);
  const read = name => JSON.parse(readFileSync(new URL(name, root), 'utf8'));
  const config = read('wrangler.jsonc');
  assert.equal(config.name, 'dottape-editor-preview');
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, false);
  for (const key of ['routes', 'route', 'd1_databases', 'r2_buckets', 'services', 'triggers', 'env'])
    assert.ok(!(key in config), key);
  assert.deepEqual(config.assets.run_worker_first, ['/api/analytics/events/v1']);
  assert.deepEqual(readdirSync(root).filter(name => /\.sql$|^(?:session|projects|suno(?:-.*)?|mcp(?:-.*)?)\.mjs$/.test(name)), []);
  assert.ok(!Object.keys(read('package.json').dependencies).some(name => name.includes('better-auth')));
});

test('the public API relays only fixed MCP paths and strips ambient credentials', async () => {
  const origin = 'https://api.dottape.dev';
  const send = (path, env = {}) => gateway.fetch(new Request(origin + path, {
    headers: {cookie: 'private', authorization: 'Bearer test'},
  }), env);
  const calls = [];
  const env = {STUDIO: {fetch(request) {
    assert.equal(request.headers.get('cookie'), null);
    calls.push([new URL(request.url).pathname, request.headers.get('authorization')]);
    return new Response(null, {status:204});
  }}};
  const paths = ['/mcp','/.well-known/oauth-protected-resource','/.well-known/oauth-protected-resource/mcp'];
  for (const path of paths) {
    assert.equal((await send(path)).status, 503);
    assert.equal((await send(path, env)).status, 204);
    assert.equal((await send(path + '?access_token=x', env)).status, 400);
  }
  assert.equal((await send('/api/studio/workspace', env)).status, 404);
  assert.deepEqual(calls, paths.map(path => [path, path === '/mcp' ? 'Bearer test' : null]));
});

test('Studio leaves provider authorization and library access to the assistant', () => {
  const root = new URL('../apps/studio/src/', import.meta.url);
  for (const file of readdirSync(root, {recursive:true}).filter(path => /\.(?:astro|[cm]?js|ts)$/.test(path))) {
    const source = readFileSync(new URL(file, root), 'utf8');
    assert.doesNotMatch(source, /(?:\bapi\.suno\.com|studio-api-prod\.suno\.com|\/suno\/|ws-suno\b|\baudio-download\b)/i, file);
  }
  for (const path of ['docs', 'translations/it', 'translations/fr', 'translations/es']) {
    const notice = readFileSync(new URL('../' + path + '/privacy.md', import.meta.url), 'utf8');
    assert.match(notice, /Suno (?:and|e|et|y) DotTape/);
    assert.doesNotMatch(notice, /Suno[^\n]*30 min/);
  }
});
