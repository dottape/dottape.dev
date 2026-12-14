import assert from 'node:assert/strict';
import test from 'node:test';
import { renderFigures } from '../apps/docs/figures.mjs';

test('Mermaid source produces a local, labelled SVG without image navigation', () => {
  const block = [
    '```mermaid',
    '%% Fig. 99 · First & last',
    '%% "Opening" leads to the final song.',
    'flowchart LR',
    '  focus[Opening] --> last[Closing]',
    '```',
  ].join('\n');
  const files = new Map();
  const html = renderFigures(block, (name, data) => files.set(name, data));
  assert.equal(files.size, 1);
  const svg = files.get('fig-99.svg');
  assert.match(svg, /<title>First &amp; last<\/title>/);
  assert.match(svg, /<desc>&quot;Opening&quot; leads to the final song\.<\/desc>/);
  assert.match(svg, /<text [^>]+>Closing<\/text>/);
  assert.doesNotMatch(svg, /<svg\b[^>]*background(?:-color)?\s*:|id="(?:grid|cross)"|<rect [^>]*width="100%"/);
  assert.match(svg, /<rect [^>]*fill="var\(--_node-fill\)"/);
  assert.doesNotMatch(svg, /@import|<script|fonts\.googleapis/);
  assert.doesNotMatch(html, /<a[ >]/);
  assert.match(html, /src="\/drawings\/fig-99\.svg"/);
  assert.match(html, /alt="&quot;Opening&quot; leads to the final song\."/);
  assert.doesNotMatch(html, /```|flowchart/);
});

test('missing captions are reported and other fenced code stays intact', () => {
  const block = '```mermaid\nflowchart LR\n A --> B\n```';
  assert.throws(() => renderFigures(block, assert.fail), /caption/);
  const json = '```json\n{"name": "a song"}\n```';
  assert.equal(renderFigures(json, assert.fail), json);
});
