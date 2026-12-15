import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { readArchive } from '../apps/docs/src/tape/archive.ts';
import { validateTape } from '../apps/docs/src/tape/manifest.ts';
import { createTape, encodeWav } from '../apps/studio/src/archive.ts';

function audio(channels = 1, frames = 8, rate = 8000) {
  return {
    numberOfChannels: channels, length: frames, sampleRate: rate,
    getChannelData: index => new Float32Array(frames).fill(index ? 1 : -1),
  };
}
const recording = (title, channels = 1) => ({ title, durationMs: 1, wav: encodeWav(audio(channels)) });
const demo = () => ({
  title: 'Côté cour', publisher: 'Élodie', sideCapacityMs: 900000,
  sides: [[recording('One'), recording('Two', 2)], [recording('Finale')]],
});

test('Studio exports a complete unsigned edition with ordered, interleaved PCM recordings', async () => {
  const request = demo();
  const read = async () => readArchive(new Uint8Array(await (await createTape(request)).arrayBuffer()));
  const files = await read();
  const { manifest, signatureCount } = await validateTape(files);
  assert.equal(signatureCount, 0);
  assert.equal(manifest.profile, 'self-contained');
  assert.equal(manifest.title, request.title);
  assert.equal(manifest.publisher, request.publisher);
  assert.deepEqual(manifest.sides.map(side => side.items.map(item => item.title)), [['One', 'Two'], ['Finale']]);
  assert.equal(files.size, 4);
  const stereo = files.get(manifest.assets[manifest.sides[0].items[1].asset].path);
  assert.deepEqual([...stereo.slice(44, 52)], [0, 128, 255, 127, 0, 128, 255, 127]);
  const next = await validateTape(await read());
  assert.notEqual(next.manifest.editionId, manifest.editionId);
  assert.deepEqual(next.manifest.assets, manifest.assets);
});

test('Studio rejects empty sides, incorrect timing, overflow and missing publisher', async () => {
  const request = demo();
  await assert.rejects(createTape({ ...request, publisher: ' ' }), /publisher/);
  await assert.rejects(createTape({ ...request, sides: [request.sides[0], []] }), /Side B/);
  request.sides[0][0].durationMs = 2;
  await assert.rejects(createTape(request), /duration differs/);
  request.sides[0][0].durationMs = 900001;
  await assert.rejects(createTape(request), /exceeds its capacity/);
});

test('Studio checks archive sizes before hashing or allocating large audio buffers', async () => {
  assert.throws(() => encodeWav(audio(2, 70000000)), RangeError);
  const request = demo();
  const large = { ...recording('Shared'), wav: new Uint8Array(2 ** 21) };
  await assert.rejects(createTape({ ...request, sides: [Array(127).fill(large), [large]] }), RangeError);
  await assert.rejects(createTape({ ...request, sides: [Array(255).fill(recording('Track')), [large]] }), RangeError);
});

test('Studio rejects unsupported channels, sample rates and recordings shorter than half a millisecond', () => {
  for (const input of [audio(3), audio(1, 8, 96000), audio(1, 3)]) {
    assert.throws(() => encodeWav(input), RangeError);
  }
  assert.equal(encodeWav(audio(1, 4)).length, 52);
});

const cover = {
  bytes: readFileSync(new URL('../examples/tidal-hours/art/cover.png', import.meta.url)),
  alt: 'Tidal Hours',
};

test('Studio saves the J-card, paired labels and ordered, linked booklet pages in an illustrated edition', async () => {
  const pages = [
    { kind: 'notes', title: 'Opening', text: 'First line\n<second>', image: cover },
    { kind: 'lyrics', title: 'Finale', text: 'Last line', track: { side: 'B', index: 0 } },
  ];
  const artwork = { cover, back: cover, spine: cover, 'label-A': cover, 'label-B': cover, pages };
  artwork.faceTypes = { A: 'full', B: 'label' };
  artwork.spindles = { A: { leftX: 50, rightX: 100, y: 30, radius: 5 } };
  const blob = await createTape({ ...demo(), artwork });
  const files = readArchive(new Uint8Array(await blob.arrayBuffer()));
  const { manifest } = await validateTape(files);
  assert.equal(manifest.profile, 'illustrated');
  const { design } = manifest;
  assert.deepEqual(design.faceTypes, artwork.faceTypes);
  assert.deepEqual(design.spindles, artwork.spindles);
  assert.deepEqual(design.pages, [{ ...pages[0], image: 'page-1' }, pages[1]]);
  assert.deepEqual([design.cover, design.back, design.spine, design.labels.A, design.labels.B],
    ['cover', 'back', 'spine', 'label-A', 'label-B']);
  for (const image of Object.values(design.images)) {
    assert.equal(image.alt, cover.alt);
    assert.deepEqual(files.get(image.path), new Uint8Array(cover.bytes));
  }
});

test('Studio rejects incomplete or incompatible illustrated data and excessive entry counts', async () => {
  const save = artwork => createTape({ ...demo(), artwork });
  await assert.rejects(save({ back: cover }), /cover/);
  await assert.rejects(save({ cover, 'label-A': cover }), /labels/);
  await assert.rejects(save({ cover: { ...cover, alt: ' ' } }), /alt/);
  const page = { kind: 'notes', title: 'Notes', text: 'Text' };
  await assert.rejects(save({ cover, pages: Array(33).fill(page) }), /32 pages/);
  await assert.rejects(save({ cover, pages: Array(32).fill({ ...page, image: cover }) }), /32 design images/);
  await assert.rejects(save({ cover, pages: [{ ...page, track: { side: 'B', index: 2 } }] }), /must reference/);
  await assert.rejects(createTape({ ...demo(), sides: [Array(254).fill(recording('Track')), [recording('Last')]],
    artwork: { cover } }), RangeError);
});
