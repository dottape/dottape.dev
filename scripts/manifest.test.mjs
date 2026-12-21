import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readArchive } from '../apps/docs/src/tape/archive.ts';
import { cassetteFormat } from '../apps/docs/src/tape/capacity.ts';
import { validateTape } from '../apps/docs/src/tape/manifest.ts';

const manifest = 'manifest.json';
const proofs = 'proofs/authors.json';
const sample = () => readArchive(readFileSync('examples/harbour-lights/harbour-lights.tape'));
const read = (files, path) => new TextDecoder().decode(files.get(path));
function edit(files, path, change) {
  const value = JSON.parse(read(files, path));
  change(value);
  files.set(path, Buffer.from(JSON.stringify(value)));
  return files;
}

test('Harbour Lights validates both credit signatures despite changes in JSON layout and key order', async () => {
  const files = edit(sample(), manifest, value => {
    const { version } = value;
    delete value.version;
    value.version = version;
  });
  const result = await validateTape(files);
  assert.equal(result.signatureCount, 2);
  assert.equal(result.editionDigest, 'de553fd19ade4f89d593ad7f5540f0df98803fccdd47533467686b2c60bcb73d');
});

test('The complete unsigned example in the canonical specification is playable as written', async () => {
  const spec = readFileSync('spec/v0.1/index.md', 'utf8');
  const source = spec.match(/```json\n([\s\S]*?)\n```/)[1];
  const result = await validateTape(new Map([[manifest, Buffer.from(source)]]));
  assert.equal(result.signatureCount, 0);
  assert.deepEqual(result.manifest.sides.map(s => s.items[0].durationMs), [1000, 500]);
});

const capacities = JSON.parse(readFileSync('conformance/v0.1/capacities.json', 'utf8'));

for (const { format, sideCapacityMs } of capacities.supported) {
  test(`${format} accepts two full sides and rejects overflow on either side independently`, async () => {
    assert.equal(cassetteFormat(sideCapacityMs), format);
    const tape = JSON.parse(readFileSync('examples/minimal.json', 'utf8'));
    Object.assign(tape, { profile: 'self-contained', publisher: 'example:artist', assets: {}, sideCapacityMs });
    const validate = () => validateTape(new Map([[manifest, Buffer.from(JSON.stringify(tape))]]));
    for (const side of tape.sides) side.items[0].durationMs = sideCapacityMs;
    await validate();
    for (const selected of tape.sides) {
      for (const side of tape.sides) side.items[0].durationMs = side === selected ? sideCapacityMs + 1 : 1;
      await assert.rejects(validate(), new RegExp(`Side ${selected.label} exceeds its capacity`));
    }
  });
}

test('Custom capacities and C120 fail even if the recordings fit', async () => {
  for (const capacity of capacities.unsupported) {
    assert.equal(cassetteFormat(capacity), undefined);
    const files = edit(sample(), manifest, value => value.sideCapacityMs = capacity);
    await assert.rejects(validateTape(files), /Unsupported sideCapacityMs/);
  }
});

test('Unsigned edition supports intros, explicit silence, reused assets and a full side', async () => {
  const files = sample();
  files.delete(proofs);
  edit(files, manifest, value => {
    delete value.credits;
    delete value.certification;
    delete value.policy;
    value.sides[0].items[0].kind = 'intro';
    value.sides[0].items.push({ kind: 'silence', durationMs: 898000 }, value.sides[1].items[0]);
  });
  assert.equal((await validateTape(files)).signatureCount, 0);
  edit(files, manifest, value => value.sides[0].items[1].durationMs++);
  await assert.rejects(validateTape(files), /Side A exceeds/);
});

test('Malformed or ambiguous JSON fails before edition hashing', async () => {
  const files = sample();
  const valid = read(files, manifest);
  for (const [source, error] of [
    ['{"titl\\u0065":"hidden",' + valid.slice(valid.indexOf('{') + 1), /Duplicate key/],
    [valid.replace('Leaving', '\\ud800'), /Unicode/],
    [valid.replace('900000', '900000.0'), /integer/],
    [valid.replace('900000', '9e5'), /integer/],
    [valid.replace('900000', '9007199254740993'), /integer/],
    ['['.repeat(17) + ']'.repeat(17), /nesting/],
    ['\ufeff' + valid, /UTF-8/],
    [Buffer.from([0xff]), /UTF-8/],
    [Buffer.alloc(1024 ** 2 + 1), /1 MiB/],
  ]) {
    files.set(manifest, Buffer.from(source));
    await assert.rejects(validateTape(files), error);
  }
});

test('Select version and profile before checking fields specific to v0.1', async () => {
  for (const [fields, error] of [
    [{ version: undefined }, /version must be a non-empty string/],
    [{ version: 2 }, /version must be a non-empty string/],
    [{ version: '0.2', profile: undefined }, /Unsupported version/],
    [{ version: '0.2', profile: 'portable' }, /Unsupported version/],
    [{ profile: null }, /profile must be a non-empty string/],
    [{ profile: ' ' }, /profile must be a non-empty string/],
    [{ profile: 'portable' }, /Unsupported profile/],
    [{ profile: 'illustrated' }, /Unknown field in manifest: representations/],
    [{ profile: 'self-contained' }, /Unknown field in manifest: representations/],
  ]) {
    const files = edit(sample(), manifest, m => Object.assign(m, fields, { representations: [] }));
    await assert.rejects(validateTape(files), error);
  }
});

test('Reject incompatible layouts, invalid media references, inconsistent timings and malformed metadata', async () => {
  for (const [change, error] of [
    [m => m.version = '1.0', /Unsupported version\. Check the version in manifest\.json\./],
    [m => m.profile = 'referenced', /self-contained/],
    [m => m.title = ' ', /title/],
    [m => m.alternate = [], /Unknown field/],
    [m => m.sides.reverse(), /precede/],
    [m => m.sides.pop(), /exactly two/],
    [m => m.sides[0].items = [], /4096/],
    [m => m.sides[1].items.push({ kind: 'silence', durationMs: 900000 }), /Side B exceeds/],
    [m => m.sides[0].items[0].durationMs--, /duration differs/],
    [m => m.sides[0].items[0].durationMs = 0, /positive/],
    [m => m.sides[0].items[0].kind = 'silence', /silence/],
    [m => m.sides[0].items[0].kind = 'external', /unknown kind/],
    [m => m.sides[0].items[0].asset = 'toString', /unknown asset/],
    [m => m.sides[1].items[0].asset = 'leaving', /unused/],
    [m => m.assets.leaving.path = 'https://example.org/song.wav', /local WAV/],
    [m => m.assets.leaving.path = 'audio/../leaving.wav', /local WAV/],
    [m => m.assets.staying.path = 'audio/Leaving.wav', /Duplicate audio/],
    [m => m.assets.leaving.byteLength++, /Byte length/],
    [m => m.policy.holderModes.push('offline'), /distinct/],
    [m => m.certification.maxCopies = 2 ** 32, /32-bit/],
    [m => m.credits[1].id = m.credits[0].id, /Duplicate credit/],
  ]) await assert.rejects(validateTape(edit(sample(), manifest, change)), error);
});

test('Checks exact archive contents and audio bytes even when metadata otherwise agrees', async () => {
  const files = sample();
  files.set('extra.txt', Buffer.alloc(0));
  await assert.rejects(validateTape(files), /undeclared/);
  files.delete('extra.txt');
  const path = 'audio/leaving.wav';
  const bytes = files.get(path);
  bytes[22] = 3;
  await assert.rejects(validateTape(files), /SHA-256/);
  edit(files, manifest, m => m.assets.leaving.sha256 = createHash('sha256').update(bytes).digest('hex'));
  await assert.rejects(validateTape(files), /16-bit PCM/);
  files.delete(path);
  await assert.rejects(validateTape(files), /Missing audio/);
});

test('Reject altered format or policy, removed evidence and reordered or forged signatures', async () => {
  const files = sample();
  files.delete(proofs);
  await assert.rejects(validateTape(files), /Missing proofs/);
  await assert.rejects(validateTape(edit(sample(), manifest, m => m.sideCapacityMs = 1800000)), /edition digest/);
  await assert.rejects(validateTape(edit(sample(), manifest, m => m.policy.publicPerformance = true)), /edition digest/);
  for (const [change, error] of [
    [p => p.signatures.reverse(), /credit order/],
    [p => p.signatures.pop(), /one signature/],
    [p => p.signatures[1].signature += '=', /Ed25519/],
    [p => p.signatures[1].signature = p.signatures[0].signature, /Invalid signature/],
  ]) await assert.rejects(validateTape(edit(sample(), proofs, change)), error);
});
