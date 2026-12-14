import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { pages, renderPage } from '../apps/docs/content.mjs';

const read = file => readFileSync(file, 'utf8');

test('public Markdown stays portable and only its H1 becomes site metadata', () => {
  for (const file of Object.values(pages)) {
    const source = read(file);
    assert.equal(source.match(/^# /gm)?.length, 1, file);
    assert.doesNotMatch(source, /[ \t]+$/m, file);
    const [title, ...body] = source.trimEnd().split('\n\n');
    assert.equal(renderPage(source).trimEnd(),
      `---\ntitle: ${JSON.stringify(title.slice(2))}\n---\n\n${body.join('\n\n')}`, file);
  }
  assert.throws(() => renderPage('---\ntitle: Draft\n---\n'), /H1/);
});

// Reproduce the two worked calculations only. No general manifest parsing or validation.
for (const [name, duration] of [['at-capacity', 900000], ['side-overflow', 900001]]) {
  test(`DT-02 illustration · ${name}`, () => {
    const file = `conformance/v0.1/${name}.json`;
    const { input, replace, expected } = JSON.parse(read(file));
    const example = resolve(dirname(file), input);
    assert.equal(example, resolve('examples/minimal.json'));
    const { sideCapacityMs, sides } = JSON.parse(read(example));
    assert.deepEqual(sides.map(side => side.label), ['A', 'B']);
    assert.equal(sideCapacityMs, 900000);
    const pointer = '/sides/0/items/0/durationMs';
    assert.deepEqual(replace, name === 'at-capacity' ? {} : { [pointer]: 900001 });
    sides[0].items[0].durationMs = replace[pointer] ?? sides[0].items[0].durationMs;
    const totals = sides.map(side => side.items.reduce((sum, item) => sum + item.durationMs, 0));
    assert.deepEqual(totals, [duration, 1000]);
    const overflow = totals.findIndex(total => total > sideCapacityMs);
    assert.deepEqual(expected, overflow === -1
      ? { result: 'pass' }
      : { result: 'fail', code: 'SIDE_CAPACITY_EXCEEDED', side: sides[overflow].label });
  });
}
