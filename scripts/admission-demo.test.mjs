import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { readArchive } from '../apps/docs/src/tape/archive.ts';
import { validateTape } from '../apps/docs/src/tape/manifest.ts';
import { admissionDemo } from './federation/admission-demo.mjs';

test('node check reproduces the pinned public object and its single-part upload marker', async () => {
  const file = await readFile(new URL('../apps/docs/public/node-check.tape', import.meta.url));
  assert.deepEqual(file, Buffer.from(await admissionDemo()));
  assert.equal(file.byteLength, 427);
  assert.equal(createHash('sha256').update(file).digest('hex'),
    'a85830d668be3f176107a77978b31df30c695c9df88f0cb465e5b6fb97c4e375');
  assert.equal(createHash('md5').update(file).digest('hex'), '4cf9c2891af3ca72191596daa0666efd');
});

test('the v0.1 reader accepts exactly two silent sides without recordings or proofs', async () => {
  const files = readArchive(await admissionDemo());
  assert.deepEqual([...files.keys()], ['manifest.json']);
  const { manifest, signatureCount } = await validateTape(files);
  assert.equal(manifest.version, '0.1');
  assert.equal(manifest.profile, 'self-contained');
  assert.equal(signatureCount, 0);
  assert.deepEqual(Object.keys(manifest.assets), []);
  for (const [index, label] of ['A', 'B'].entries()) {
    assert.equal(manifest.sides[index].label, label);
    assert.deepEqual(manifest.sides[index].items, [{ kind: 'silence', durationMs: 1000 }]);
  }
});
