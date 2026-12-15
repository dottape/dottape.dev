import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import pilot from '../conformance/federation/peer-pilot.json' with { type: 'json' };

// Worked examples only. This models no real peer, endorsement, balance or transfer.
test('RFC 0013/0016 · a node replaces only a missing or damaged block, including a short tail', () => {
  const sha = bytes => createHash('sha256').update(bytes).digest('hex');
  const bytes = Buffer.alloc(pilot.archiveBytes);
  const blocks = [];
  for (let i = 0; i < bytes.length; i += pilot.blockBytes) {
    blocks.push(bytes.subarray(i, i + pilot.blockBytes).fill(blocks.length + 1));
  }
  assert.deepEqual(blocks.map(b => b.length), pilot.expectedBlockLengths);
  const hashes = blocks.map(sha);
  for (const [sources, missing] of [
    [[blocks[0], null, blocks[2]], [1]],
    [[blocks[0], blocks[0], blocks[2]], [1]],
    [[blocks[0], blocks[1], Buffer.alloc(pilot.blockBytes)], [2]],
    [[null, null, null], [0, 1, 2]],
  ]) {
    const requested = [];
    const assembled = sources.map((block, index) => {
      if (block && sha(block) === hashes[index]) return block;
      requested.push(index);
      return blocks[index];
    });
    assert.deepEqual(requested, missing);
    assert.equal(sha(Buffer.concat(assembled)), sha(bytes));
  }
});

test('RFC 0014/0017 · three voluntary slots and no private replica', () => {
  const shelf = new Set();
  for (const {slot, accepted, cleared, expected} of pilot.shelf) {
    const reserve = accepted && cleared && slot >= 1 && slot <= 3 && !shelf.has(slot);
    assert.equal(reserve ? 'reserve' : 'reject', expected);
    if (reserve) shelf.add(slot);
  }
  assert.equal(shelf.size, 3);
  const sizes = ['opus', 'flac'].map(codec => {
    const file = 'conformance/v0.2/tidal-hours/' + codec + '.delivery.json';
    return Math.round(3 * JSON.parse(readFileSync(file, 'utf8')).record.bytes / 1e6);
  });
  assert.deepEqual(sizes, [327, 509]);
});

test('RFC 0015/0018 · one verified window, one upload and one UTC cap across devices', () => {
  const windows = new Set(), batches = new Set();
  // Use 240 billion units per point to represent both whole hours and individual bytes exactly.
  const unit = 240n * 1000000000n;
  let amount = 0n;
  for (const entry of pilot.availability) {
    const key = entry.archive + '/' + entry.window;
    if (windows.has(key)) continue;
    windows.add(key);
    amount += BigInt(entry.hours) * (entry.rare ? 2n : 1n) * unit / 240n;
  }
  assert.equal(amount * 5n, unit);
  for (const {id, bytes, expectedTotalDTK} of pilot.verifiedUploadBatches) {
    if (!batches.has(id)) amount += BigInt(bytes) * 240n;
    batches.add(id);
    const capped = amount > 3n * unit ? 3n * unit : amount;
    assert.equal(capped * 100n, BigInt(expectedTotalDTK.replace('.', '')) * unit);
  }
});
