import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const figures = new URL('../docs/figures/', import.meta.url);
const drawings = [
  new URL('../apps/docs/public/cassette.svg', import.meta.url),
  ...readdirSync(figures).filter(name => name.endsWith('.svg')).map(name => new URL(name, figures)),
];

for (const file of drawings) {
  test(`${file.pathname.split('/').pop()} leaves the paper and grid to the page`, () => {
    const svg = readFileSync(file, 'utf8');
    const [, width, height] = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
    assert.doesNotMatch(svg, new RegExp(`<rect\\b[^>]*width="${width}"[^>]*height="${height}"`));
    assert.doesNotMatch(svg, /<pattern id="(?:grid|paper)"/);
  });
}
