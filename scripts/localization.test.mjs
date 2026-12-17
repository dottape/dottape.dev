import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { documentPage, foundingContributors, pages } from '../apps/docs/content.mjs';
import { codes, language, localPath } from '../apps/docs/src/i18n/languages.ts';
import { siteText } from '../apps/docs/src/i18n/site.ts';
import { diagnostic } from '../apps/docs/src/i18n/diagnostics.ts';

const read = file => readFileSync(file, 'utf8');
test('the language picker changes only the locale prefix', () => {
  for (const code of codes) {
    const path = localPath('/fr/spec/v0.1/', code);
    assert.equal(language(path), code);
    assert.equal(localPath(path, 'en'), '/spec/v0.1/');
    assert.equal(localPath(path, code), path);
  }
  assert.equal(localPath('/items/', 'es'), '/es/items/');
});

test('public translations preserve normative IDs, example code and numbered figures', () => {
  const tokens = source => source.match(/DT-\d+|Fig\. \d+|^```(?:json|text)\n[\s\S]*?^```/gm) ?? [];
  for (const [slug, source] of Object.entries(pages)) {
    const expected = tokens(read(source));
    for (const code of codes.slice(1)) {
      const file = 'translations/' + code + '/' + slug + '.md';
      const text = read(file);
      assert.match(text, /^# .+\n\n/);
      assert.deepEqual(tokens(text), expected, file);
    }
  }
});

test('the contributors link matches the page title and contribution links in every language', () => {
  for (const code of codes) {
    const source = read(code === 'en' ? pages.contributors : `translations/${code}/contributors.md`);
    assert.equal(source.split('\n')[0], '# ' + siteText(code)('Contributors'));
    assert.ok(source.includes('(https://github.com/frnwtr)'), code);
    assert.ok(source.includes('(https://github.com/dottape/dottape.dev/issues)'), code);
  }
});

test('the original Founding Contributors anchor leads to Adana’s credit in every language', () => {
  for (const code of codes) {
    const path = localPath('/founding-contributors/', code);
    const contributors = documentPage('contributors', code);
    assert.ok(contributors.split('## Founding Contributors\n')[1]?.includes(`](${path})`), code);
    assert.ok(documentPage('community', code).includes(`](${path})`), code);
    const { entries } = foundingContributors(code);
    assert.deepEqual(entries.map(c => [c.number, c.name]), foundingContributors('en').entries.map(c => [c.number, c.name]));
    assert.equal(new Set(entries.map(c => c.number)).size, entries.length);
    const first = entries[0];
    assert.equal(first.number, '001');
    assert.equal(first.name, 'Adana');
    assert.ok(first.story.includes('https://www.producthunt.com/products/dottape?comment=6156842'));
    if (code === 'en') assert.equal(first.badge, 'First external feedback overall');
  }
});

test('validator messages retain identifiers while translating the surrounding text', () => {
  assert.equal(diagnostic('Side B exceeds its capacity.', 'it'), 'Lato B supera la capacità.');
  assert.equal(diagnostic('Duplicate key in manifest.json: a:b.', 'fr'), 'Clé en double dans manifest.json : a:b.');
  assert.equal(diagnostic('Missing audio file: audio/test.wav.', 'es'), 'Falta el archivo de audio: audio/test.wav.');
  assert.equal(diagnostic('Unknown diagnostic.', 'fr'), 'Unknown diagnostic.');
});
