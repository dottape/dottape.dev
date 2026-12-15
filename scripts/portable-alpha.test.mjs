import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkDelivery, checkModel, readRecord, sha } from './v02/model.mjs';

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
