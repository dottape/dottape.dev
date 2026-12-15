import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { readArchive } from '../apps/docs/src/tape/archive.ts';
import { validatePortable } from '../apps/docs/src/tape/portable.ts';
import { createPortableTape } from '../apps/studio/src/portable.ts';
import { pack } from '../apps/studio/src/archive.ts';
import { sha } from './v02/model.mjs';
import { silence } from './helpers/silence.mjs';

const cover = {
  bytes: readFileSync(new URL('../examples/tidal-hours/art/cover.png', import.meta.url)),
  alt: 'Tidal Hours',
};
const track = (title, codec) => ({
  title, codec, frames: 960, audio: Buffer.from(silence[codec], 'base64'), masterDigest: sha(Buffer.alloc(3840)),
});
const demo = (codec = 'opus') => ({
  title: 'Côté cour', publisher: 'Élodie', sideCapacityMs: 900000,
  sides: [[track('One', codec), track('Two', codec)], [track('Finale', codec)]],
});

for (const codec of ['opus', 'flac']) {
  for (const artwork of [undefined, { cover, pages: [{ kind: 'notes', title: 'Opening', text: 'First line\n<second>' }] }]) {
    const profile = artwork ? 'portable-alpha2' : 'portable-alpha1';
    test('Studio exports signed v0.2 ' + profile + ' with only ' + codec + ' audio', async () => {
      const blob = await createPortableTape({ ...demo(codec), artwork });
      const files = readArchive(new Uint8Array(await blob.arrayBuffer()));
      const { editorial, representation } = await validatePortable(files);
      const manifest = JSON.parse(new TextDecoder().decode(files.get('manifest.json')));
      assert.equal(manifest.version, '0.2');
      assert.equal(manifest.profile, profile);
      assert.equal(editorial.parties[0].name, 'Élodie');
      assert.deepEqual(editorial.sides.flatMap(s => s.tracks.map(t => t.title)), ['One', 'Two', 'Finale']);
      assert.equal(representation.codec, codec);
      assert.deepEqual([...files.keys()].filter(path => path.startsWith('audio/')),
        ['a1', 'a2', 'b1'].map(id => 'audio/' + id + '.' + codec));
      if (artwork) assert.deepEqual(editorial.design.pages, artwork.pages);
    });
  }
}

test('Studio refuses mixed codecs, WAV data and incorrect frame counts before signing', async () => {
  for (const patch of [
    track('Different', 'flac'), { codec: 'wav' }, { audio: Buffer.from('RIFF') }, { frames: 959 },
  ]) {
    const request = demo();
    Object.assign(request.sides[1][0], patch);
    await assert.rejects(createPortableTape(request));
  }
  await assert.rejects(createPortableTape({ ...demo(), publisher: ' ' }));
});

test('Studio reserves two metadata entries and counts artwork against the ZIP limit', async () => {
  const song = track('Track', 'opus');
  await assert.rejects(createPortableTape({ ...demo(), sides: [Array(253).fill(song), [song]], artwork: { cover } }), RangeError);
  const files = new Map(Array.from({ length: 257 }, (_, i) => [String(i), new Uint8Array()]));
  assert.throws(() => pack(files), RangeError);
});
