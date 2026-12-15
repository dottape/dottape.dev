import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readArchive } from '../apps/docs/src/tape/archive.ts';
import { canonical, readJson } from '../apps/docs/src/tape/manifest.ts';
import { pack } from '../apps/studio/src/archive.ts';
import { portable } from './helpers/public-tape.mjs';
import { digest, sha } from './v02/model.mjs';
import { readPublicTape } from './federation/metadata.mjs';

const classic = readFileSync('examples/harbour-lights/harbour-lights.tape');
const json = value => Buffer.from(canonical(value));

test('the legacy catalog keeps edition credits separate and never infers stream permission', async () => {
  const tape = await readPublicTape(classic);
  assert.equal(tape.archiveDigest, sha(classic));
  assert.equal(tape.bytes, classic.length);
  assert.equal(tape.representationDigest, null);
  assert.equal(tape.stream, false);
  assert.equal(tape.parties[0].name, null);
  assert.equal(tape.editionCredits.length, 2);
  assert.deepEqual(tape.tracks[0], { side: 'A', position: 1, recordingId: 'leaving', title: 'Leaving', credits: [] });
  assert.doesNotMatch(JSON.stringify(tape), /private-stream|\.wav|example:label/);
});

test('legacy pauses preserve item positions and unknown credit scopes cannot invent a track link', async () => {
  const files = readArchive(classic);
  const manifest = readJson(files, 'manifest.json');
  manifest.sides[0].items.unshift({ kind: 'silence', durationMs: 1000 });
  manifest.credits = [{ id: 'guest', role: 'writer', scope: 'unspecified' }];
  files.delete('proofs/authors.json');
  files.set('manifest.json', json(manifest));
  const tape = await readPublicTape(await pack(files).bytes());
  assert.equal(tape.tracks[0].position, 2);
  assert.deepEqual(tape.tracks[0].credits, []);
  assert.deepEqual(tape.parties, [{ partyId: 'guest', publicKey: null, name: null }]);
});

test('portable public projection joins contributors, works and occurrences without exposing archive internals', async () => {
  const bytes = await portable();
  const tape = await readPublicTape(bytes);
  const { editorial, representation } = readJson(readArchive(bytes), 'manifest.json');
  assert.equal(tape.editionDigest, digest(editorial));
  assert.equal(tape.representationDigest, digest(representation));
  assert.equal(tape.archiveDigest, sha(bytes));
  assert.equal(tape.stream, true);
  assert.deepEqual(tape.parties, editorial.parties);
  assert.deepEqual(tape.tracks[1].credits[1], { partyId: 'm', role: 'writer', workId: 'song' });
  assert.doesNotMatch(JSON.stringify(tape), /Internal text|masterDigest|audioDigest|\.flac|publisherKey/);
});

test('the last credit can prevent a download or disable streaming for the whole edition', async () => {
  for (const uses of [['local-play'], ['stream', 'local-play']]) {
    await assert.rejects(readPublicTape(await portable(uses)), /must permit download/);
  }
  for (const uses of [['stream', 'download'], ['local-play', 'download']]) {
    assert.equal((await readPublicTape(await portable(uses))).stream, false);
  }
});

test('the catalog checks the signed manifest even if the ZIP checksums were recomputed', async () => {
  const files = readArchive(await portable());
  const manifest = readJson(files, 'manifest.json');
  manifest.editorial.title = 'Replacement';
  manifest.representation.editionDigest = digest(manifest.editorial);
  files.set('manifest.json', json(manifest));
  await assert.rejects(readPublicTape(await pack(files).bytes()), /Invalid edition proof/);
});
