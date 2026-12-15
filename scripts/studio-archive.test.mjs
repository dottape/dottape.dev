import assert from 'node:assert/strict';
import test from 'node:test';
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
