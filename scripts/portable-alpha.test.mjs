import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readArchive } from '../apps/docs/src/tape/archive.ts';
import { checkArtwork, checkDelivery, checkModel, demoKey, digest, readRecord, sha } from './v02/model.mjs';

// Signed snapshots from the full local decode. The lab command separately
// computes hashes and frame counts from the large media, outside routine CI.
function snapshot(codec = 'flac') {
  const read = name => readRecord(readFileSync('conformance/v0.2/tidal-hours/' + codec + '.' + name + '.json'), name);
  const manifest = read('manifest'), proofs = read('proofs'), delivery = read('delivery');
  const assets = { 'manifest.json': {}, 'proofs.json': {} };
  const tracks = manifest.editorial.sides.flatMap(s => s.tracks);
  for (const [index, t] of manifest.representation.tracks.entries()) {
    assets['audio/' + t.recordingId + '.' + codec] = { digest: t.audioDigest, frames:t.frames, pcm:tracks[index].masterDigest };
  }
  for (const {role} of manifest.editorial.design) {
    const path = 'art/' + role + '.png';
    assets[path] = { digest:sha(readFileSync('examples/tidal-hours/' + path)) };
  }
  return { manifest, proofs, assets, delivery };
}

test('portable-alpha1 · both C90 proofs cover one edition with independent deliveries', () => {
  const results = ['flac','opus'].map(codec => {
    const {manifest, proofs, assets, delivery} = snapshot(codec);
    for (const side of manifest.editorial.sides) {
      assert.equal(side.tracks.reduce((n,t) => n+t.frames, 0), 2700*48000);
    }
    const result = checkModel(manifest, proofs, assets);
    assert.equal(result.complete, true);
    assert.deepEqual(result.simulatedUses, ['local-play','stream']);
    checkDelivery(delivery, manifest.editorial.publisherKey, {...delivery.record, representationDigest:result.representationDigest});
    assert.throws(() => checkDelivery(delivery, manifest.editorial.publisherKey, {...delivery.record, bytes:1}));
    return result;
  });
  assert.equal(results[0].editionDigest, results[1].editionDigest);
  assert.notEqual(results[0].representationDigest, results[1].representationDigest);
});

test('portable-alpha1 · missing proof stays incomplete, foreign or damaged proof fails', () => {
  const {manifest, proofs, assets} = snapshot();
  const first = proofs.authorship[0];
  proofs.authorship.pop();
  assert.equal(checkModel(manifest, proofs, assets).complete, false);
  proofs.authorship.push(first);
  assert.throws(() => checkModel(manifest, proofs, assets), /author list/);
  proofs.authorship.pop();
  proofs.representation = snapshot('opus').proofs.representation;
  assert.throws(() => checkModel(manifest, proofs, assets), /representation proof/);
});

test('portable-alpha1 · reject overrun, reordered media, altered image and extra payload', () => {
  for (const [change, reason] of [
    [({manifest:m}) => m.editorial.sides[1].tracks[2].frames++, /capacity/],
    [({manifest:m}) => m.representation.tracks.reverse(), /recordingId/],
    [({assets:a}) => a['audio/b3.flac'].frames--, /length/],
    [({assets:a}) => a['audio/b2.flac'].pcm = '0'.repeat(64), /master/],
    [({assets:a}) => a['art/cover.png'].digest = '0'.repeat(64), /artwork/],
    [({assets:a}) => a['private-note.txt'] = {}, /contents/],
    [({manifest:m}) => m.editorial.sides[0].tracks[0].credits.pop(), /edition/],
  ]) {
    const original = snapshot();
    change(original);
    assert.throws(() => checkModel(original.manifest, original.proofs, original.assets), reason);
  }
});

test('portable-alpha1 · canonical JSON rejects ambiguous and non-canonical records', () => {
  for (const text of ['{"a":1,"a":2}', '{"z":2,"a":1}', '{"a":1}\n', '{"a":9007199254740992}']) {
    assert.throws(() => readRecord(Buffer.from(text), 'manifest.json'));
  }
});

// Reuse the complete v0.1 design verbatim, including full faces, spindle
// openings, both track links, and a page illustration distinct from the cover.
function illustratedSnapshot(codec) {
  const {manifest, assets} = snapshot(codec);
  const original = readArchive(readFileSync('examples/harbour-lights-illustrated/harbour-lights-illustrated.tape'));
  const {design} = JSON.parse(Buffer.from(original.get('manifest.json')).toString());
  const images = new Map();
  for (const name of Object.keys(assets)) if (name.startsWith('art/')) delete assets[name];
  for (const {path} of Object.values(design.images)) {
    images.set(path, original.get(path));
    assets[path] = {digest: sha(original.get(path))};
  }
  const key = demoKey();
  manifest.profile = 'portable-alpha2';
  manifest.editorial.design = design;
  manifest.editorial.publisherKey = key.publicKey;
  manifest.representation.editionDigest = digest(manifest.editorial);
  const proofs = {edition: key.sign('edition', manifest.editorial),
    representation: key.sign('representation', manifest.representation), authorship: []};
  return {manifest, proofs, assets, images};
}

test('portable-alpha2 · the complete illustrated design belongs to the signed edition', async () => {
  for (const codec of ['opus', 'flac']) {
    const {manifest, proofs, assets, images} = illustratedSnapshot(codec);
    await checkArtwork(manifest, images);
    assert.equal(checkModel(manifest, proofs, assets).complete, false);
    const cover = assets['artwork/cover.png'];
    cover.digest = '0'.repeat(64);
    assert.throws(() => checkModel(manifest, proofs, assets), /Wrong artwork/);
    cover.digest = sha(images.get('artwork/cover.png'));
    manifest.editorial.design.pages.reverse();
    assert.throws(() => checkModel(manifest, proofs, assets), /Wrong edition/);
    manifest.representation.editionDigest = digest(manifest.editorial);
    assert.throws(() => checkModel(manifest, proofs, assets), /Invalid edition proof/);
  }
});

test('portable-alpha2 · reject invalid page links, missing artwork and mismatched profiles', async () => {
  const {manifest, images, proofs, assets} = illustratedSnapshot('opus');
  const page = manifest.editorial.design.pages.find(p => p.track);
  page.track.index = manifest.editorial.sides[0].tracks.length;
  await assert.rejects(checkArtwork(manifest, images), /must reference a track/);
  page.track.index--;
  await checkArtwork(manifest, images);
  images.delete('artwork/back.png');
  await assert.rejects(checkArtwork(manifest, images), /Missing image/);
  manifest.profile = 'portable-alpha1';
  assert.throws(() => checkModel(manifest, proofs, assets), /Wrong design profile/);
  const legacy = snapshot('opus');
  legacy.manifest.profile = 'portable-alpha2';
  assert.throws(() => checkModel(legacy.manifest, legacy.proofs, legacy.assets), /Wrong design profile/);
});
