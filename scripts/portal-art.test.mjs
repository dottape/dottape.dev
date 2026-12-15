import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { readArchive } from '../apps/docs/src/tape/archive.ts';
import { validateTape } from '../apps/docs/src/tape/manifest.ts';
import { demos } from '../apps/docs/registry/pins.mjs';
import artwork from '../apps/docs/portals/artwork.json' with { type: 'json' };
import { cassette, gallery, preview } from '../apps/docs/portals/edition-art.mjs';

test('only the two pinned illustrated demos provide verified public PNGs', () => {
  const root = new URL('../apps/docs/portals/public/art/', import.meta.url);
  const files = [];
  const illustrated = demos.filter(demo => demo.profile === 'illustrated');
  assert.deepEqual(Object.keys(artwork).sort(), illustrated.map(demo => demo.edition).sort());
  for (const pin of illustrated) {
    const { archive, images } = artwork[pin.edition];
    assert.equal(archive, pin.archive);
    assert.deepEqual(Object.keys(images).sort(), ['A','B','cover']);
    for (const { sha256, width, height } of Object.values(images)) {
      const file = sha256 + '.png';
      const png = readFileSync(new URL(file, root));
      assert.equal(createHash('sha256').update(png).digest('hex'), sha256);
      assert.equal(png.readUInt32BE(0), 0x89504e47);
      assert.equal(png.readUInt32BE(16), width);
      assert.equal(png.readUInt32BE(20), height);
      files.push(file);
    }
  }
  assert.deepEqual(readdirSync(root).sort(), files.sort());
});

test('each gallery and ranking uses the original face for its edition and side', () => {
  for (const pin of demos.slice(1)) {
    const { images } = artwork[pin.edition];
    for (const side of ['A','B']) {
      const html = gallery(pin, 'it', new URL('https://registry.dottape.dev/it/?face=' + side));
      assert.match(html, /cassette-it\.svg#shell/);
      assert.doesNotMatch(html, /href="[^"]+\.svg"|0 0 800 500/);
      for (const slot of [side, 'cover']) assert.ok(html.includes(images[slot].sha256));
      assert.ok(html.includes('value="' + side + '" checked'));
      assert.ok(preview(pin.edition + '/' + side + '/1', 'fr').includes(images[side].sha256));
    }
    assert.doesNotMatch(cassette({ ...pin, archive: 'other' }, 'es'), /\/art\//);
  }
  assert.doesNotMatch(cassette(demos[0], 'en'), /\/art\//);
  assert.equal(preview('unknown', 'en'), '');
});

test('the bundled illustrated edition uses the exact images from its design manifest', async () => {
  const file = new URL('../examples/harbour-lights-illustrated/harbour-lights-illustrated.tape', import.meta.url);
  const entries = readArchive(readFileSync(file));
  const { manifest: { design }, editionDigest } = await validateTape(entries);
  const rendered = artwork[editionDigest].images;
  for (const [slot, id] of Object.entries({
    cover: design.cover, ...design.labels,
  })) {
    assert.equal(rendered[slot].sha256, design.images[id].sha256);
  }
});
