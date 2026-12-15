// Isolated simulation only. This never contacts a network, issues a token or grants access.
import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { createReadStream, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { canonical } from '../../apps/docs/src/tape/manifest.ts';
import { digest, readRecord, checkDelivery } from './model.mjs';

const root = process.argv[2] ?? 'output/c90';
const read = path => readRecord(readFileSync(join(root, path)), path);
const mappings = [];
let editionDigest;
for (const codec of ['flac','opus']) {
  const name = 'tidal-hours-' + codec + '.tape';
  const manifest = read(codec + '/manifest.json');
  const hash = createHash('sha256');
  let bytes = 0;
  for await (const chunk of createReadStream(join(root, name))) {
    bytes += chunk.length;
    hash.update(chunk);
  }
  editionDigest ??= digest(manifest.editorial);
  assert.equal(editionDigest, digest(manifest.editorial));
  assert.equal(editionDigest, manifest.representation.editionDigest);
  assert.equal(manifest.representation.codec, codec);
  const representationDigest = digest(manifest.representation);
  checkDelivery(read(name + '.delivery.json'), manifest.editorial.publisherKey,
    {archiveDigest:hash.digest('hex'), bytes, representationDigest});
  mappings.push(representationDigest);
}
const copy = { issuer:'example:tidal-hours', serial:17, editionDigest, representations:mappings,
  simulation:true, candidateChainId:84532, minted:false };
writeFileSync(join(root, 'copy-17.simulation.json'), canonical(copy));

// Independent from the wallet and the archive. Keep the ephemeral key in memory only.
const { subtle } = webcrypto;
const key = await subtle.generateKey({ name:'AES-GCM', length:256 }, false, ['encrypt','decrypt']);
const iv = webcrypto.getRandomValues(new Uint8Array(12));
const context = recipient => ({ name:'AES-GCM', iv,
  additionalData:Buffer.from(canonical({editionDigest, serial:17, recipient, purpose:'dedication'})) });
const note = Buffer.from('For the last ferry home.');
const sealed = await subtle.encrypt(context('original'), key, note);
assert.deepEqual(Buffer.from(await subtle.decrypt(context('original'), key, sealed)), note);
const otherKey = await subtle.generateKey({ name:'AES-GCM', length:256 }, false, ['decrypt']);
await assert.rejects(subtle.decrypt(context('original'), otherKey, sealed), {name:'OperationError'});
await assert.rejects(subtle.decrypt(context('next-holder'), key, sealed), {name:'OperationError'});
console.log('Simulated copy 17 binds both downloads. Original recipient only. No message or key persisted.');
