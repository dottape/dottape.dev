import test from 'node:test';
import assert from 'node:assert/strict';
import { pages, publicSource } from '../apps/docs/content.mjs';
import { renderFigures } from '../apps/docs/figures.mjs';
import { codes } from '../apps/docs/src/i18n/languages.ts';

for (const lang of codes) {
  test(`Blueprint · all ${lang} Mermaid diagrams retain accessible captions and unique panel references`, () => {
    const files = new Map();
    for (const slug of Object.keys(pages)) {
      const blocks = publicSource(slug, lang).match(/^```mermaid\n[\s\S]*?^```$/gm) ?? [];
      for (const block of blocks) {
        const html = renderFigures(block, (name, svg) => files.set(name, svg), lang);
        assert.match(html, /<img[^>]+alt="[^"]+"/);
        assert.match(html, /<figcaption>/);
      }
    }
    assert.equal(files.size, 30);
    for (const [file, svg] of files) {
      const panels = [...svg.matchAll(/class="(?:node|actor)"/g)].length;
      const refs = [...svg.matchAll(/<text class="reference"[^>]+>(\d+)<\/text>/g)].map(m => Number(m[1]));
      assert.ok(panels >= 2, file);
      assert.deepEqual(refs.sort((a,b) => a - b), Array.from({ length: panels }, (_, i) => i + 1), file);
      assert.match(svg, /<title>[^<]+<\/title>\s*<desc>[^<]+<\/desc>/, file);
      assert.doesNotMatch(svg, /@import|<script|foreignObject|NaN|undefined/, file);
      const readings = { '22': 2, '35': 1, '37': 4, '41': 5 };
      assert.equal(svg.match(/class="reading"/g)?.length ?? 0, readings[file.slice(4,6)] ?? 0, file);
    }
  });
}
