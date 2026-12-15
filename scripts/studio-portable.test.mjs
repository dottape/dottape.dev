import assert from 'node:assert/strict';
import test from 'node:test';
import { encodeWav } from '../apps/studio/src/archive.ts';
import { readArchive } from '../apps/docs/src/tape/archive.ts';
import { createPortableTape, directMaster, remainingMs, stereoMaster } from '../apps/studio/src/portable.ts';
import { checkModel, readRecord, sha } from './v02/model.mjs';

// Like portable-alpha.test.mjs, separate the metadata test from a real codec round trip.
const track = frames => ({
  title: 'Wind', frames, durationMs: Math.round(frames / 48),
  masterDigest: sha('master'), opus: new Uint8Array([1, 2, 3]),
});
const side = 2700 * 48000;
const demo = () => ({
  title: 'Local study', publisher: 'Mira', sideCapacityMs: 2700000,
  sides: [[track(side - 1), track(1)], [track(side)]],
});

test('Studio v0.2 accounts for individual frames across tracks and sides before rounding', async () => {
  const request = demo();
  assert.equal(remainingMs(request.sides[0], 2700000), 0);
  request.sides[0][1] = track(2);
  assert.equal(remainingMs(request.sides[0], 2700000), -1 / 48);
  await assert.rejects(createPortableTape(request), RangeError);
  await assert.rejects(createPortableTape({ ...demo(), sides:[[],[track(1)]] }), RangeError);
  await assert.rejects(createPortableTape({ ...demo(), sides:[Array(254).fill(track(1)),[track(1)]] }), RangeError);
});

test('Studio v0.2 seals the representation without claiming verified authors or distribution rights', async () => {
  const blob = await createPortableTape(demo());
  const files = readArchive(new Uint8Array(await blob.arrayBuffer()));
  const read = name => readRecord(files.get(name), name);
  const manifest = read('manifest.json'), proofs = read('proofs.json');
  const assets = { 'manifest.json': {}, 'proofs.json': {} };
  for (const {recordingId, frames} of manifest.representation.tracks) {
    const name = 'audio/' + recordingId + '.opus';
    assets[name] = { frames, digest: sha(files.get(name)) };
  }
  const check = () => checkModel(manifest, proofs, assets);
  const result = check();
  assert.equal(result.complete, false);
  assert.deepEqual(result.simulatedUses, ['local-play']);
  assert.deepEqual(proofs.authorship, []);
  assert.equal(manifest.editorial.parties[0].name, 'Mira');
  assert.equal(manifest.representation.codec, 'opus');
  proofs.edition = proofs.representation;
  assert.throws(check, /Invalid edition proof/);
});

test('Studio normalizes mono to two channels and clamps 16-bit samples before Opus encoding', () => {
  const audio = { sampleRate:48000, numberOfChannels:1, length:3, getChannelData: () => [-1, 0.5, 1] };
  assert.deepEqual([...stereoMaster(audio)], [-32768,-32768,16384,16384,32767,32767]);
  assert.throws(() => stereoMaster({...audio, sampleRate:44100}), RangeError);
  assert.throws(() => stereoMaster({...audio, numberOfChannels:6}), RangeError);
});

test('Studio v0.2 preserves canonical stereo master bytes without a decoder conversion', () => {
  const full = { sampleRate:48000, numberOfChannels:2, length:48,
    getChannelData: ch => Float32Array.of(...(ch === 0 ? [16385 / 32768, 0] : [1, -1]), ...Array(46).fill(0)) };
  const wav = encodeWav(full);
  const raw = directMaster(wav.buffer);
  assert.deepEqual([...raw.slice(0,4)], [16385, 32767, 0, -32768]);
  assert.equal(sha(raw), sha(wav.subarray(44)));
  assert.equal(directMaster(encodeWav({...full, sampleRate:44100}).buffer), undefined);
  wav[0] = 0;
  assert.equal(directMaster(wav.buffer), undefined);
});
