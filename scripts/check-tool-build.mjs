import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { telemetryURL } from '../analytics/telemetry.mjs';

for (const app of ['docs', 'studio']) {
  const dist = 'apps/' + app + '/dist/';
  const page = readFileSync(dist + (app === 'docs' ? 'playground/index.html' : 'index.html'), 'utf8');
  if (app === 'docs') assert.match(page, /id="tool-events"/, 'Missing Playground opt-in mount');
  const scripts = [...page.matchAll(/<script\b[^>]*\bsrc="\/(_astro\/[\w.\-]+\.js)"/g)];
  const sources = scripts.map(([, path]) => readFileSync(dist + path, 'utf8'));
  assert.ok(sources.some(source => source.includes('tool-transmissions') && source.includes(telemetryURL)),
    app + ' must load the opt-in control with the API event destination');
}
