import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { encodeWav } from './helpers/wav.mjs';
import { silence } from './helpers/silence.mjs';
import { readArchive } from '../apps/docs/src/tape/archive.ts';
import { createPortableTape, createStudioKey, directMaster, remainingMs, stereoMaster } from '../apps/studio/src/portable.ts';
import { readPublicTape } from './federation/metadata.mjs';
import { checkModel, readRecord, sha } from './v02/model.mjs';

const track = frames => ({
  title: 'Wind', frames, codec: 'opus',
  masterDigest: sha(Buffer.alloc(3840)), audio: Buffer.from(silence.opus, 'base64'),
});
const side = 2700 * 48000;
const demo = () => ({
  title: 'Local study', publisher: 'Mira', sideCapacityMs: 2700000,
  sides: [[track(960), track(960)], [track(960)]],
});

test('Studio v0.2 accounts for individual frames across tracks and sides before rounding', async () => {
  const request = demo();
  request.sides[0] = [track(side - 1), track(1)];
  assert.equal(remainingMs(request.sides[0], 2700000), 0);
  request.sides[0][1] = track(2);
  assert.equal(remainingMs(request.sides[0], 2700000), -1 / 48);
  await assert.rejects(createPortableTape(request), RangeError);
  await assert.rejects(createPortableTape({ ...demo(), sides:[[],[track(1)]] }), RangeError);
  await assert.rejects(createPortableTape({ ...demo(), sides:[Array(254).fill(track(1)),[track(1)]] }), RangeError);
});

test('Studio v0.2 seals the representation without claiming verified authors or distribution rights', async () => {
  const cover = { bytes: readFileSync(new URL('../examples/tidal-hours/art/cover.png', import.meta.url)), alt: 'Tidal Hours' };
  const page = { kind: 'lyrics', title: 'Wind', text: 'North\nSouth', track: { side: 'A', index: 1 } };
  const artwork = {
    cover, back: cover, spine: cover, 'label-A': cover, 'label-B': cover,
    pages: [{ ...page, image: cover }, { kind: 'credits', title: 'Thanks', text: 'Mira' }],
  };
  artwork.faceTypes = { A: 'full', B: 'label' };
  artwork.spindles = { A: { leftX: 50, rightX: 100, y: 30, radius: 5 } };
  const blob = await createPortableTape({ ...demo(), artwork });
  const files = readArchive(new Uint8Array(await blob.arrayBuffer()));
  const read = name => readRecord(files.get(name), name);
  const manifest = read('manifest.json'), proofs = read('proofs.json');
  const assets = { 'manifest.json': {}, 'proofs.json': {} };
  for (const {recordingId, frames} of manifest.representation.tracks) {
    const name = 'audio/' + recordingId + '.opus';
    assets[name] = { frames, digest: sha(files.get(name)) };
  }
  assert.equal(manifest.profile, 'portable-alpha2');
  const { design } = manifest.editorial;
  assert.deepEqual(design.faceTypes, artwork.faceTypes);
  assert.deepEqual(design.spindles, artwork.spindles);
  assert.deepEqual(design.pages, [{ ...page, image: 'page-1' }, artwork.pages[1]]);
  assert.deepEqual(design.labels, { A: 'label-A', B: 'label-B' });
  assert.equal(design.back, 'back');
  assert.equal(design.spine, 'spine');
  for (const { path, sha256, alt } of Object.values(design.images)) {
    assert.deepEqual(files.get(path), new Uint8Array(cover.bytes));
    assert.equal(alt, cover.alt);
    assert.equal(sha256, sha(cover.bytes));
    assets[path] = { digest: sha(cover.bytes) };
  }
  const check = () => checkModel(manifest, proofs, assets);
  const result = check();
  assert.equal(result.complete, false);
  assert.deepEqual(result.simulatedUses, ['local-play']);
  assert.deepEqual(proofs.authorship, []);
  assert.equal(manifest.editorial.parties[0].name, 'Mira');
  assert.equal(manifest.representation.codec, 'opus');
  design.images.cover.alt = 'Changed';
  assert.throws(check, /Wrong edition/);
  design.images.cover.alt = artwork.cover.alt;
  proofs.edition = proofs.representation;
  assert.throws(check, /Invalid edition proof/);
});

test('Publishing requires explicit approval for download and separate permission for streaming', async () => {
  const key = await createStudioKey();
  assert.equal(key.privateKey.extractable, false);
  const prepare = async distribution => new Uint8Array(await (await createPortableTape({ ...demo(), distribution })).arrayBuffer());
  await assert.rejects(readPublicTape(await prepare()), /permit download/);
  for (const confirmed of [false, undefined, 'true']) {
    await assert.rejects(prepare({ key, confirmed, stream: true }), /confirmation/);
  }
  const identities = new Set();
  for (const stream of [undefined, 'true', true]) {
    const bytes = await prepare({ key, confirmed: true, stream });
    const metadata = await readPublicTape(bytes);
    identities.add(metadata.editionDigest);
    assert.equal(metadata.stream, stream === true);
    const files = readArchive(bytes);
    const { editorial } = readRecord(files.get('manifest.json'), 'manifest.json');
    for (const { tracks } of editorial.sides) {
      for (const track of tracks) {
        assert.deepEqual(track.credits[0].uses, stream === true ? ['local-play', 'download', 'stream'] : ['local-play', 'download']);
      }
    }
    assert.deepEqual(readRecord(files.get('proofs.json'), 'proofs.json').authorship, []);
  }
  assert.equal(identities.size, 2);
});

test('Publishing keeps an illustrated edition intact across Opus and FLAC in one approved session', async () => {
  const key = await createStudioKey();
  const cover = { bytes: readFileSync(new URL('../examples/tidal-hours/art/cover.png', import.meta.url)), alt: 'Tidal Hours' };
  const build = async (codec, key) => {
    const input = demo();
    for (const track of input.sides.flat()) {
      track.codec = codec;
      track.audio = Buffer.from(silence[codec], 'base64');
    }
    const blob = await createPortableTape({ ...input, artwork: { cover }, distribution: { key, confirmed: true } });
    return readPublicTape(new Uint8Array(await blob.arrayBuffer()));
  };
  const opus = await build('opus', key);
  const flac = await build('flac', key);
  assert.equal(opus.editionDigest, flac.editionDigest);
  assert.notEqual(opus.representationDigest, flac.representationDigest);
  assert.notEqual(opus.archiveDigest, flac.archiveDigest);
  assert.notEqual(opus.editionDigest, (await build('opus', await createStudioKey())).editionDigest);
});

test('Studio normalizes mono to two channels and clamps 16-bit samples before portable encoding', () => {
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

test('Studio v0.2 rejects incomplete artwork, invalid PNGs and missing track references', async () => {
  const save = artwork => createPortableTape({ ...demo(), artwork });
  const cover = { bytes: readFileSync(new URL('../examples/tidal-hours/art/cover.png', import.meta.url)), alt: 'Test' };
  await assert.rejects(save({ back: cover }), /cover/);
  await assert.rejects(save({ cover, 'label-A': cover }), /labels/);
  await assert.rejects(save({ cover: { ...cover, bytes: new Uint8Array(4) } }), /PNG/);
  await assert.rejects(save({ cover: { ...cover, alt: ' ' } }), /alt/);
  await assert.rejects(save({ cover: { ...cover, bytes: new Uint8Array(8 * 1024 ** 2 + 1) } }), /too large/);
  const page = { kind: 'notes', title: 'A', text: 'B', track: { side: 'A', index: 3 } };
  await assert.rejects(save({ cover, pages: Array(33).fill(page) }), /32 pages/);
  await assert.rejects(save({ cover, pages: Array(32).fill({ ...page, image: cover }) }), /32 design images/);
  await assert.rejects(save({ cover, pages: [page] }), /must reference/);
});

test('Studio v0.2 preserves the audio-only profile when artwork is empty', async () => {
  const blob = await createPortableTape({ ...demo(), artwork: { pages: [] } });
  const files = readArchive(new Uint8Array(await blob.arrayBuffer()));
  const manifest = readRecord(files.get('manifest.json'), 'manifest.json');
  assert.equal(manifest.profile, 'portable-alpha1');
  assert.deepEqual(manifest.editorial.design, []);
  assert.equal(files.size, 5);
});
