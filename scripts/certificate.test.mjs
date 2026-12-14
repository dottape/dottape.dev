import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash, createPublicKey, verify } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const folder = 'examples/harbour-lights';
const archive = folder + '/harbour-lights.tape';
const read = name => readFileSync(folder + '/' + name);
const manifest = JSON.parse(read('manifest.json'));
const proofs = JSON.parse(read('proofs.json'));
const metadata = JSON.parse(read('metadata.json'));
const { chainId, contract, tokenId, edition, copy } = JSON.parse(read('certificate.json'));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

// The fixture has ASCII keys and safe integers only. This is not a general JCS implementation.
function digest(value) {
  return sha256(JSON.stringify(value, (_, item) => {
    if (item?.constructor !== Object) return item;
    return Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]));
  }));
}

function validSignatures(input, evidence) {
  const message = Buffer.concat([Buffer.from('DotTape/edition/v0.1\n'), Buffer.from(digest(input), 'hex')]);
  return input.credits.every(({ id, publicKey }, i) => {
    const statement = evidence.signatures[i];
    const key = createPublicKey({ format: 'jwk', key: { kty: 'OKP', crv: 'Ed25519', x: publicKey } });
    return statement?.author === id && verify(null, message, key, Buffer.from(statement.signature, 'base64url'));
  });
}

test('Harbour Lights · verify both detached signatures and reject altered sides or terms', () => {
  assert.equal(manifest.credits.length, 2);
  assert.equal(proofs.editionDigest, digest(manifest));
  assert.equal(edition.editionDigest, proofs.editionDigest);
  assert.equal(edition.evidenceDigest, digest(proofs));
  assert.ok(validSignatures(manifest, proofs));
  assert.equal(validSignatures({ ...manifest, sides: manifest.sides.toReversed() }, proofs), false);
  assert.equal(validSignatures({ ...manifest, policy: { ...manifest.policy, publicPerformance: true } }, proofs), false);
  assert.equal(validSignatures(manifest, { signatures: proofs.signatures.slice(0, 1) }), false);
});

test('Harbour Lights · bind copy 17 to the edition and immutable display metadata', () => {
  assert.equal(chainId, '84532');
  assert.equal(contract, null);
  assert.equal(tokenId, '17001');
  assert.equal(copy.copyNumber, 17);
  assert.equal(copy.editionDigest, edition.editionDigest);
  assert.equal(edition.maxCopies, manifest.certification.maxCopies);
  assert.ok(copy.copyNumber > 0 && copy.copyNumber <= edition.maxCopies);
  assert.deepEqual(metadata.properties, {
    profile: 'dottape-erc721/0.1', editionId: manifest.editionId,
    ...edition, copyNumber: copy.copyNumber,
  });
  assert.equal(copy.metadataDigest, digest(metadata));
  assert.notEqual(copy.metadataDigest, digest({ ...metadata, name: 'Another copy' }));
});

// Read only this repository fixture. No general archive extraction or production reader.
const noUnzip = spawnSync('unzip', ['-v']).error?.code === 'ENOENT';
test('Harbour Lights · verify archive entries, media bytes and declared durations', {
  skip: noUnzip && 'The optional archive check requires unzip',
}, () => {
  const entry = name => execFileSync('unzip', ['-p', archive, name]);
  const names = execFileSync('unzip', ['-Z1', archive], { encoding: 'utf8' }).trim().split('\n');
  assert.deepEqual(names.sort(), ['manifest.json', 'proofs/authors.json',
    ...Object.values(manifest.assets).map(asset => asset.path)].sort());
  assert.deepEqual(entry('manifest.json'), read('manifest.json'));
  assert.deepEqual(entry('proofs/authors.json'), read('proofs.json'));
  for (const side of manifest.sides) {
    const [track] = side.items;
    const asset = manifest.assets[track.asset];
    const audio = entry(asset.path);
    assert.equal(audio.length, asset.byteLength);
    assert.equal(sha256(audio), asset.sha256);
    // The sample tones use a 44-byte PCM WAV header.
    assert.equal(audio.toString('ascii', 8, 12), 'WAVE');
    assert.equal(audio.readUInt32LE(40) * 1000 / audio.readUInt32LE(28), track.durationMs);
    audio[44] ^= 1;
    assert.notEqual(sha256(audio), asset.sha256);
  }
});
