import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { crc32, deflateSync } from 'node:zlib';
import { readArchive } from '../apps/docs/src/tape/archive.ts';
import { validateTape } from '../apps/docs/src/tape/manifest.ts';

const sample = readFileSync('examples/harbour-lights/harbour-lights.tape');
const path = 'artwork/cover.png';

function chunk(type, data) {
  const block = Buffer.alloc(12 + data.length);
  block.writeUInt32BE(data.length);
  block.write(type, 4);
  data.copy(block, 8);
  block.writeUInt32BE(crc32(block.subarray(4, -4)), block.length - 4);
  return block;
}

// Default to one opaque red pixel. Malformed header fixtures never allocate a large raster.
function png({ width = 1, height = 1, depth = 8, colour = 6, interlace = 0, extra = [] } = {}, pixels = Buffer.from([0, 255, 0, 0, 255])) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header.set([depth, colour, 0, 0, interlace], 8);
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header), ...extra,
    chunk('IDAT', deflateSync(pixels)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function tape(change = () => {}, bytes = png()) {
  const files = readArchive(sample);
  const manifest = JSON.parse(files.get('manifest.json'));
  delete manifest.credits;
  files.delete('proofs/authors.json');
  manifest.profile = 'illustrated';
  const image = {
    mediaType: 'image/png', path, alt: 'A red signal light.', byteLength: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  };
  manifest.design = {
    images: { red: image }, cover: 'red', back: 'red', spine: 'red', labels: { A: 'red', B: 'red' },
    pages: [
      { kind: 'lyrics', title: 'Leaving', text: 'Low tide\nHigh water', track: { side: 'A', index: 0 } },
      { kind: 'credits', title: 'Design', text: 'The band' },
      { kind: 'thanks', title: 'Thanks', text: 'To the crew' },
      { kind: 'notes', title: 'Studio', text: 'Recorded on the pier.' },
      { kind: 'artwork', title: 'Signal', text: 'A light ashore', image: 'red' },
    ],
  };
  files.set(path, bytes);
  change(manifest.design, manifest, files);
  files.set('manifest.json', Buffer.from(JSON.stringify(manifest)));
  return files;
}

test('illustrated v0.1 binds reusable art, ordered pages and plain lyrics to the edition', async () => {
  const { manifest, editionDigest } = await validateTape(tape());
  assert.equal(manifest.design.pages[0].text, 'Low tide\nHigh water');
  const reordered = await validateTape(tape(d => d.pages.reverse()));
  assert.notEqual(reordered.editionDigest, editionDigest);
  const coverOnly = await validateTape(tape((d, m) => m.design = { images: d.images, cover: 'red' }));
  assert.equal(coverOnly.manifest.design.cover, 'red');
  const original = readArchive(sample);
  await assert.rejects(validateTape(tape((_, m, files) => {
    m.credits = JSON.parse(original.get('manifest.json')).credits;
    files.set('proofs/authors.json', original.get('proofs/authors.json'));
  })), /edition digest/);
});

test('face types are independent, optional and bound to the illustrated edition', async () => {
  const cases = JSON.parse(readFileSync('conformance/v0.1/face-types.json'));
  const legacy = await validateTape(tape());
  assert.equal(Object.hasOwn(legacy.manifest.design, 'faceTypes'), false);
  const digests = new Set([legacy.editionDigest]);
  for (const faceTypes of cases.valid) {
    const { manifest, editionDigest } = await validateTape(tape(d => d.faceTypes = faceTypes));
    assert.deepEqual(manifest.design.faceTypes, faceTypes);
    assert.ok(!digests.has(editionDigest));
    digests.add(editionDigest);
  }
  for (const faceTypes of cases.invalid) {
    await assert.rejects(validateTape(tape(d => d.faceTypes = faceTypes)), /design\.faceTypes/);
  }
  await assert.rejects(validateTape(tape(d => {
    delete d.labels;
    d.faceTypes = cases.valid[0];
  })), /requires design\.labels/);
});

test('spindle openings are optional, side-specific and bounded by the named face image', async () => {
  const { image, valid, invalid } = JSON.parse(readFileSync('conformance/v0.1/spindles.json'));
  const bytes = png(image, Buffer.alloc((1 + 4 * image.width) * image.height));
  const types = { A: 'full', B: 'full' };
  const inspect = (spindles, faceTypes = types) =>
    validateTape(tape(d => Object.assign(d, { spindles, faceTypes }), bytes));
  const plain = await inspect(undefined);
  for (const side of ['A', 'B']) {
    for (const holes of valid) {
      const result = await inspect({ [side]: holes });
      assert.deepEqual(result.manifest.design.spindles, { [side]: holes });
      assert.notEqual(result.editionDigest, plain.editionDigest);
    }
    for (const holes of invalid) {
      await assert.rejects(inspect({ [side]: holes }), /design\.spindles|Only safe integer literals/);
    }
    await assert.rejects(inspect({ [side]: valid[0] }, { ...types, [side]: 'label' }), /requires a full face/);
  }
  await inspect({ A: valid[0], B: valid[1] });
  for (const spindles of [null, [], {}, { C: valid[0] }]) {
    await assert.rejects(inspect(spindles), /design\.spindles/);
  }
  await assert.rejects(validateTape(tape(d => d.spindles = { A: valid[0] }, bytes)), /design\.spindles/);
  await assert.rejects(validateTape(tape((d, _, files) => {
    const tiny = png();
    d.images.small = { ...d.images.red, path: 'artwork/small.png', byteLength: tiny.length,
      sha256: createHash('sha256').update(tiny).digest('hex') };
    files.set(d.images.small.path, tiny);
    d.labels.B = 'small';
    d.faceTypes = types;
    d.spindles = { B: valid[0] };
  }, bytes)), /design\.spindles\.B/);
});

test('reject inconsistent profiles, unsafe artwork, missing or tampered files and unlisted inventory', async () => {
  for (const [change, error] of [
    [(_, m) => m.sideCapacityMs = 3600000, /Unsupported sideCapacityMs/],
    [(_, m) => m.profile = 'self-contained', /illustrated/],
    [(_, m) => delete m.design, /illustrated/],
    [d => d.privateDedication = 'private', /Unknown field/],
    [d => d.images = {}, /1–32 design/],
    [d => d.images = Array(33).fill(null).reduce((a, _, i) => ({ ...a, [i]: {} }), {}), /1–32 design/],
    [d => d.images.red.path = 'https://example.org/cover.png', /local PNG/],
    [d => d.images.red.path = 'artwork/../x.png', /local PNG/],
    [d => d.images.red.mediaType = 'image/svg+xml', /local PNG/],
    [d => d.images.red.alt = ' ', /alt/],
    [d => d.images.red.byteLength++, /Byte length/],
    [d => d.images.other = { ...d.images.red, path: 'artwork/Cover.png' }, /Duplicate image/],
    [(_, __, files) => files.delete(path), /Missing image/],
    [(_, __, files) => files.get(path)[0]++, /SHA-256/],
    [(_, __, files) => files.set('artwork/other.png', png()), /undeclared/],
    [(d, _, files) => {
      d.images.spare = { ...d.images.red, path: 'artwork/spare.png' };
      files.set('artwork/spare.png', png());
    }, /unused images/],
  ]) await assert.rejects(validateTape(tape(change)), error);
});

test('reject bad references, missing labels and malformed booklet pages', async () => {
  for (const [change, error] of [
    [d => d.cover = 'toString', /unknown image/],
    [d => delete d.labels.A, /labels.A/],
    [d => d.labels.B = 'absent', /unknown image/],
    [d => d.pages = [], /1–32 booklet/],
    [d => d.pages = Array(33).fill(d.pages[0]), /1–32 booklet/],
    [d => d.pages[0].kind = 'html', /unknown kind/],
    [d => d.pages[0].image = 'missing', /unknown image/],
    [d => d.pages[0].title = '', /title/],
    [d => d.pages[0].text = '  ', /text/],
    [d => d.pages[0].track.side = 'C', /zero-based/],
    [d => d.pages[0].track.index = 1, /zero-based/],
    [d => d.pages[0].track.index = -1, /zero-based/],
    [(_, m) => m.sides[0].items.unshift({ kind: 'silence', durationMs: 1 }), /zero-based/],
  ]) await assert.rejects(validateTape(tape(change)), error);
});

test('reject unbounded, truncated, animated or damaged PNGs even with updated SHA-256', async () => {
  const corrupt = png();
  corrupt[corrupt.length - 1] ^= 1;
  for (const [bytes, error] of [
    [Buffer.alloc(8 * 1024 * 1024 + 1), /8 MiB/],
    [Buffer.from('<svg/>'), /truncated PNG/],
    [corrupt, /truncated PNG/],
    [png().subarray(0, -12), /truncated PNG/],
    [Buffer.concat([png(), Buffer.alloc(1)]), /truncated PNG/],
    [png({ extra: [chunk('acTL', Buffer.alloc(8))] }), /Animated PNG/],
    [png({ width: 0 }), /dimensions/],
    [png({ height: 4097 }), /dimensions/],
    [png({ width: 4096, height: 2048 }), /dimensions/],
    [png({ depth: 16 }), /8-bit/],
    [png({ colour: 3 }), /8-bit/],
    [png({ interlace: 1 }), /non-interlaced/],
  ]) await assert.rejects(validateTape(tape(undefined, bytes)), error);
});

test('illustrated Harbour Lights binds its words, designer and art to a distinct edition', async () => {
  const root = 'examples/harbour-lights-illustrated/';
  const files = readArchive(readFileSync(root + 'harbour-lights-illustrated.tape'));
  const base = readArchive(sample);
  for (const [member, source] of [['manifest.json', 'manifest.json'], ['proofs/authors.json', 'proofs.json']]) {
    assert.deepEqual(files.get(member), readFileSync(root + source));
  }
  const { manifest, signatureCount, editionDigest } = await validateTape(files);
  assert.equal(editionDigest, '534f5bfa01fb7edb5af1d464c21fae9ad6681684aa2f97d7328c2f6eea2c6ea4');
  assert.deepEqual(manifest.design.faceTypes, { A: 'full', B: 'full' });
  const sockets = { leftX: 242, rightX: 1022, y: 344, radius: 66 };
  assert.deepEqual(manifest.design.spindles, { A: sockets, B: sockets });
  manifest.design.spindles.A.radius--;
  files.set('manifest.json', Buffer.from(JSON.stringify(manifest)));
  await assert.rejects(validateTape(files), /edition digest/);
  manifest.design.spindles.A.radius++;
  assert.equal(signatureCount, 3);
  assert.equal(manifest.credits.at(-1).role, 'designer');
  assert.equal(Object.keys(manifest.design.images).length, 6);
  assert.deepEqual(manifest.design.pages.map(p => p.kind), ['notes', 'lyrics', 'thanks', 'artwork', 'lyrics', 'credits']);
  assert.notEqual(manifest.editionId, (await validateTape(base)).manifest.editionId);
  for (const { path } of Object.values(manifest.assets)) assert.deepEqual(files.get(path), base.get(path));
  manifest.design.pages[2].text += '!';
  files.set('manifest.json', Buffer.from(JSON.stringify(manifest)));
  await assert.rejects(validateTape(files), /edition digest/);
});
