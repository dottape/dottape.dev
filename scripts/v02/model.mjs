import assert from 'node:assert/strict';
import { createHash, createPublicKey, generateKeyPairSync, sign, verify } from 'node:crypto';
import { canonical, readJson } from '../../apps/docs/src/tape/manifest.ts';

export const sha = bytes => createHash('sha256').update(bytes).digest('hex');
export const digest = object => sha(canonical(object));

export function readRecord(bytes, name) {
  const value = readJson(new Map([[name, bytes]]), name);
  assert.ok(Buffer.from(canonical(value)).equals(bytes), 'Expected canonical ' + name);
  return value;
}

export function demoKey() {
  const key = generateKeyPairSync('ed25519');
  return { publicKey: Buffer.from(key.publicKey.export({ format: 'jwk' }).x, 'base64url').toString('base64'),
    sign: (purpose, object) => sign(null, message(purpose, object), key.privateKey).toString('base64') };
}

function message(purpose, object) {
  return Buffer.concat([Buffer.from('DotTape/' + purpose + '/v0.2\n'), Buffer.from(digest(object), 'hex')]);
}

function decode(text, length) {
  const raw = Buffer.from(text, 'base64');
  assert.ok(raw.length === length && raw.toString('base64') === text, 'Invalid Base64');
  return raw;
}

function checkSignature(key, purpose, object, signature) {
  const publicKey = createPublicKey({ format: 'jwk', key: {
    kty: 'OKP', crv: 'Ed25519', x: decode(key, 32).toString('base64url'),
  } });
  assert.ok(verify(null, message(purpose, object), publicKey, decode(signature, 64)), 'Invalid ' + purpose + ' proof');
}

const tracks = editorial => editorial.sides.flatMap(side => side.tracks);

export function statement(editorial, partyId) {
  const credits = tracks(editorial).flatMap(track => track.credits);
  const contributionIds = [...new Set(credits.filter(c => c.partyId === partyId).map(c => c.contributionId))].sort();
  return { editionDigest: digest(editorial), partyId, contributionIds };
}

// Run after structural schema validation. This is a local example, never legal clearance.
export function checkModel({ editorial, representation }, proofs, assets) {
  assert.deepEqual(editorial.sides.map(s => s.side), ['A', 'B']);
  for (const side of editorial.sides) {
    const total = side.tracks.reduce((n, track) => n + track.frames, 0);
    assert.ok(total <= editorial.sideCapacitySeconds * 48000, 'Side capacity exceeded');
  }
  const editionDigest = digest(editorial);
  assert.equal(representation.editionDigest, editionDigest, 'Wrong edition');
  const originals = tracks(editorial);
  assert.equal(originals.length, representation.tracks.length, 'Incomplete representation');
  const recordings = new Map(), contributions = new Set(), parties = new Map(), used = new Set();
  const expected = new Set(['manifest.json', 'proofs.json']);
  for (const party of editorial.parties) {
    assert.ok(!parties.has(party.partyId), 'Duplicate party');
    decode(party.publicKey, 32);
    parties.set(party.partyId, party.publicKey);
  }
  for (const image of editorial.design) {
    const file = 'art/' + image.role + '.png';
    assert.ok(!expected.has(file), 'Duplicate design role');
    expected.add(file);
    assert.equal(assets[file]?.digest, image.digest, 'Wrong artwork ' + file);
  }
  for (const [i, source] of originals.entries()) {
    const encoded = representation.tracks[i];
    for (const key of ['recordingId','frames','sampleRate']) assert.equal(encoded[key], source[key], 'Wrong ' + key);
    const id = source.recordingId;
    if (recordings.has(id)) {
      assert.deepEqual(recordings.get(id), { source, encoded }, 'Conflicting repeated recording');
      continue;
    }
    recordings.set(id, { source, encoded });
    for (const credit of source.credits) {
      assert.ok(parties.has(credit.partyId), 'Unknown party');
      assert.ok(!contributions.has(credit.contributionId), 'Duplicate contribution');
      contributions.add(credit.contributionId);
      used.add(credit.partyId);
    }
    const file = 'audio/' + id + '.' + representation.codec;
    expected.add(file);
    const audio = assets[file];
    assert.equal(audio?.digest, encoded.audioDigest, 'Audio hash mismatch for ' + file);
    assert.equal(audio.frames, source.frames, 'Decoded length mismatch');
    if (representation.codec === 'flac') assert.equal(audio.pcm, source.masterDigest, 'Wrong source master');
  }
  assert.deepEqual(new Set(Object.keys(assets)), expected, 'Unexpected archive contents');
  assert.equal(parties.size, used.size, 'Unused party');
  checkSignature(editorial.publisherKey, 'edition', editorial, proofs.edition);
  checkSignature(editorial.publisherKey, 'representation', representation, proofs.representation);
  const signed = new Set();
  for (const {partyId, signature} of proofs.authorship) {
    assert.ok(parties.has(partyId) && !signed.has(partyId), 'Invalid author list');
    checkSignature(parties.get(partyId), 'authorship', statement(editorial, partyId), signature);
    signed.add(partyId);
  }
  const uses = ['local-play', 'stream', 'download'].filter(use =>
    originals.every(t => t.credits.every(c => c.uses.includes(use))));
  return { editionDigest, representationDigest: digest(representation),
    complete: signed.size === parties.size, simulatedUses: uses };
}

export function checkDelivery(envelope, publisherKey, expected) {
  assert.deepEqual(envelope.record, expected, 'External delivery record mismatch');
  checkSignature(publisherKey, 'delivery', envelope.record, envelope.signature);
}
