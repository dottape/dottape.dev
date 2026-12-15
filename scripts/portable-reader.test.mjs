import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { canonical } from '../apps/docs/src/tape/manifest.ts';
import { validatePortable } from '../apps/docs/src/tape/portable.ts';
import { demoKey, digest, sha, statement } from './v02/model.mjs';

// 20 ms stereo silence at 48 kHz, encoded with ffmpeg -bitexact -metadata_header_padding 0.
const silence = {
  opus: 'T2dnUwACAAAAAAAAAAAcyxGEAAAAAFi8ZNgBE09wdXNIZWFkAQI4AYC7AAAAAABPZ2dTAAAAAAAAAAAAABzLEYQBAAAA0OUFdQEuT3B1c1RhZ3MGAAAAZmZtcGVnAQAAABQAAABlbmNvZGVyPUxhdmMgbGlib3B1c09nZ1MABPgEAAAAAAAAHMsRhAIAAAAEtUhzAgMD/P/+/P/+',
  flac: 'ZkxhQwAAACIDwAPAAAAAAA+QC7gC8AAAAAAAAAAAAAAAAAAAAAAAAAAAhAAADgYAAABmZm1wZWcAAAAA//h6GAADv6sAAAAAAAAZQw==',
};
const publisher = demoKey(), artist = demoKey();
const image = readFileSync('examples/tidal-hours/art/cover.png');
const json = value => Buffer.from(canonical(value));

function fixture(codec = 'opus', change = () => {}) {
  const audio = Buffer.from(silence[codec], 'base64');
  const partyId = 'artist';
  const timing = { recordingId: 'song', frames: 960, sampleRate: 48000 };
  const editorial = {
    title: 'After dark', terms: 'Private', publisherKey: publisher.publicKey, sideCapacitySeconds: 900,
    parties: [{ partyId, name: 'Author', publicKey: artist.publicKey }],
    sides: ['A', 'B'].map(side => ({ side, tracks: [{
      ...timing, title: 'Silence', masterDigest: sha(Buffer.alloc(960 * 4)),
      credits: ['singer', 'author'].map(role => ({
        partyId, role, contributionId: role, workId: 'work', uses: ['local-play'],
      })),
    }] })),
    design: [{ role: 'cover', alt: 'Tidal Hours', digest: sha(image) }],
  };
  const representation = { codec, tracks: editorial.sides.map(() => ({ ...timing, audioDigest: sha(audio) })) };
  change(editorial, representation, audio);
  representation.editionDigest = digest(editorial);
  const manifest = { version: '0.2', profile: 'portable-alpha1', editorial, representation };
  const proofs = {
    edition: publisher.sign('edition', editorial), representation: publisher.sign('representation', representation),
    authorship: [{ partyId, signature: artist.sign('authorship', statement(editorial, partyId)) }],
  };
  return new Map([['manifest.json', json(manifest)], ['proofs.json', json(proofs)], ['art/cover.png', image],
    ['audio/song.' + codec, audio]]);
}

for (const codec of ['opus', 'flac']) {
  test('portable reader authenticates ' + codec + ' and counts a repeated contribution once', async () => {
    const files = fixture(codec);
    const result = await validatePortable(files);
    assert.equal(result.signatureCount, 1);
    assert.equal(result.complete, true);
    assert.equal(result.localPlay, true);
    assert.equal(result.editionDigest, digest(result.editorial));
    assert.equal(result.representationDigest, digest(result.representation));
    const proofs = JSON.parse(files.get('proofs.json'));
    files.set('proofs.json', json({ ...proofs, authorship: [] }));
    const incomplete = await validatePortable(files);
    assert.equal(incomplete.complete, false);
    assert.equal(incomplete.signatureCount, 0);
    files.get('audio/song.' + codec)[0] ^= 1;
    await assert.rejects(validatePortable(files), /Audio hash/);
  });
}

test('portable reader applies the intersection of all declared local permissions', async () => {
  const files = fixture('opus', editorial => {
    for (const side of editorial.sides) side.tracks[0].credits[1].uses = [];
  });
  assert.equal((await validatePortable(files)).localPlay, false);
});

test('portable reader rejects invalid declarations even with fresh publisher signatures', async () => {
  for (const [change, error] of [
    [e => { e.title = ' '; }, /text/],
    [e => { e.parties[0].unexpected = true; }, /fields/],
    [e => { e.sides[0].tracks[0].frames = 43200001; }, /capacity/],
    [e => { e.sides[1].tracks[0].title = 'Changed'; }, /Conflicting/],
    [e => { e.sides[0].tracks[0].credits[0].uses.push('local-play'); }, /uses/],
    [e => { e.sides[0].tracks[0].credits[0].partyId = 'unknown'; }, /Unknown/],
    [e => { e.sides[0].tracks[0].credits[0].contributionId = 'author'; }, /Duplicate contribution/],
    [e => { e.design[0].digest = '0'.repeat(64); }, /artwork/],
    [(_, r) => { r.tracks.pop(); }, /mapping/],
    [(e, r) => {
      for (const side of e.sides) side.tracks[0].frames++;
      for (const track of r.tracks) track.frames++;
    }, /Opus frame count/],
    [(_, r, audio) => {
      audio[37] = 1;
      for (const track of r.tracks) track.audioDigest = sha(audio);
    }, /OpusHead/],
  ]) await assert.rejects(validatePortable(fixture('opus', change)), error);
});

test('portable reader rejects malformed or tampered proofs and unexpected contents', async () => {
  const files = fixture();
  const proofs = JSON.parse(files.get('proofs.json'));
  for (const changes of [
    { edition: proofs.representation }, { representation: proofs.edition }, { extra: false },
    { authorship: [...proofs.authorship, ...proofs.authorship] },
    { authorship: [{ partyId: 'artist', signature: proofs.edition }] },
  ]) {
    files.set('proofs.json', json({ ...proofs, ...changes }));
    await assert.rejects(validatePortable(files));
  }
  files.set('proofs.json', Buffer.from(JSON.stringify(proofs) + '\n'));
  await assert.rejects(validatePortable(files), /canonical/);
  files.set('proofs.json', json(proofs));
  files.set('spare', Buffer.from('hidden'));
  await assert.rejects(validatePortable(files), /Unexpected archive/);
});
