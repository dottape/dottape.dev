import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign, verify } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const { masterBytes, editorial, editionDigest, representations, archives, remaster, authorship } =
  JSON.parse(readFileSync('conformance/v0.2/identity.json', 'utf8'));
const recordings = editorial.sides.flatMap(side => side.tracks);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

// As in certificate.test.mjs, this JCS subset assumes ASCII keys and safe integers.
function digest(value) {
  return sha256(JSON.stringify(value, (_, item) => {
    if (item?.constructor !== Object) return item;
    return Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]));
  }));
}

function message(domain, hex) {
  return Buffer.concat([Buffer.from('DotTape/' + domain + '/v0.2\n'), Buffer.from(hex, 'hex')]);
}

test('editorial identity binds the ordered masters, credits, design, timing and terms', () => {
  assert.deepEqual(masterBytes.map(sha256), recordings.map(track => track.masterDigest));
  assert.equal(digest(editorial), editionDigest);
  const revised = structuredClone(editorial);
  const track = revised.sides.flatMap(side => side.tracks).find(t => t.recordingId === remaster.recordingId);
  track.masterDigest = sha256(remaster.masterBytes);
  assert.equal(digest(revised), remaster.editionDigest);
  assert.notEqual(remaster.editionDigest, editionDigest);
  for (const change of [
    draft => draft.sides.reverse(),
    draft => draft.credits.pop(),
    draft => draft.design.label = 'red',
    draft => draft.sides[0].tracks[0].gapMs++,
    draft => draft.terms.version = 'demo-2'
  ]) {
    const draft = structuredClone(editorial);
    change(draft);
    assert.notEqual(digest(draft), editionDigest);
  }
});

test('one signed edition has two separately signed representations of identical audible timing', () => {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const signature = sign(null, message('edition', editionDigest), privateKey);
  assert.equal(verify(null, message('edition', remaster.editionDigest), publicKey, signature), false);
  assert.equal(verify(null, message('representation', editionDigest), publicKey, signature), false);
  assert.deepEqual(representations.map(r => r.mapping.codec), ['flac', 'opus']);
  const [flac, opus] = representations;
  assert.notEqual(flac.representationDigest, opus.representationDigest);
  for (const { audioBytes, mapping, representationDigest } of representations) {
    assert.equal(verify(null, message('edition', mapping.editionDigest), publicKey, signature), true);
    assert.deepEqual(mapping.tracks.map(t => t.recordingId), recordings.map(t => t.recordingId));
    assert.deepEqual(mapping.tracks.map(t => t.audioDigest), audioBytes.map(sha256));
    mapping.tracks.forEach(({ frames, sampleRate }, i) => {
      assert.equal(frames * 1000, sampleRate * recordings[i].durationMs);
    });
    assert.equal(digest(mapping), representationDigest);
    const proof = sign(null, message('representation', representationDigest), privateKey);
    const valid = candidate => verify(null, message('representation', digest(candidate)), publicKey, proof);
    assert.equal(valid(mapping), true);
    assert.equal(valid(mapping === flac.mapping ? opus.mapping : flac.mapping), false);
    const replaced = structuredClone(mapping);
    replaced.tracks[0].audioDigest = sha256('replacement');
    assert.equal(valid(replaced), false);
  }
});

test('repacking changes the external archive digest while retaining the FLAC mapping', () => {
  const [first, second, repack] = archives;
  for (const archive of archives) assert.equal(sha256(archive.archiveBytes), archive.archiveDigest);
  assert.equal(first.representationDigest, representations[0].representationDigest);
  assert.equal(second.representationDigest, representations[1].representationDigest);
  assert.equal(repack.representationDigest, first.representationDigest);
  assert.notEqual(first.archiveDigest, repack.archiveDigest);
});

// All credits in this example are authors. Keys represent an independent, simulated party registry.
test('one attestation covers multiple roles for the same party and cannot cover another author', () => {
  const parties = new Set(editorial.credits.map(c => c.partyId));
  const keys = new Map([...parties].map(id => [id, generateKeyPairSync('ed25519')]));
  function attest(statement, signer = statement.partyId) {
    const signature = sign(null, message('authorship', digest(statement)), keys.get(signer).privateKey);
    return { statement, signature };
  }
  function complete(proofs) {
    return parties.size > 0 && proofs.length === parties.size && [...parties].every(partyId => {
      const contributionIds = editorial.credits.filter(c => c.partyId === partyId).map(c => c.contributionId).sort();
      const expected = digest({ editionDigest, partyId, contributionIds });
      return proofs.some(({ statement, signature }) => digest(statement) === expected &&
        verify(null, message('authorship', expected), keys.get(partyId).publicKey, signature));
    });
  }

  for (const entry of authorship) assert.equal(digest(entry.statement), entry.statementDigest);
  const [mira, sol] = authorship.map(({ statement }) => attest(statement));
  assert.deepEqual(mira.statement.contributionIds, ['c1', 'c2']);
  assert.equal(complete([mira, sol]), true);
  assert.equal(complete([mira]), false);
  assert.equal(complete([mira, attest(sol.statement, 'mira')]), false);
  for (const contributionIds of [['c1'], ['c1', 'c3'], ['c2', 'c1']]) {
    assert.equal(complete([attest({ ...mira.statement, contributionIds }), sol]), false);
  }
  assert.equal(complete([attest({ ...mira.statement, editionDigest: remaster.editionDigest }), sol]), false);
});
