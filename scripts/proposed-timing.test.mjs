import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const { sides, packageSizes } = JSON.parse(readFileSync('conformance/v0.2/timing.json', 'utf8'));

// Twice the least common multiple of the proposed rates also represents
// a half-frame exactly, so the tie-breaking rule can be tested.
const ticksPerSecond = 2n * 7056000n;
const opusFrame = ticksPerSecond / 48000n;
const boundary = ticks => (ticks + opusFrame / 2n) / opusFrame;

test('RFC 0008 · exact side capacity and cumulative Opus boundaries', () => {
  for (const { items, capacitySeconds, fits, excessMicroseconds, opusFrames } of sides) {
    let ticks = 0n;
    const output = [];
    for (const { frames, rate, repeat = 1 } of items) {
      assert.equal(ticksPerSecond % BigInt(rate), 0n);
      const duration = BigInt(frames) * ticksPerSecond / BigInt(rate);
      for (let i = 0; i < repeat; i++) {
        output.push(Number(boundary(ticks + duration) - boundary(ticks)));
        ticks += duration;
      }
    }
    const excess = ticks - BigInt(capacitySeconds) * ticksPerSecond;
    assert.equal(excess <= 0n, fits);
    if (excessMicroseconds !== undefined) {
      assert.equal(excess * 1000000n, BigInt(excessMicroseconds) * ticksPerSecond);
    }
    if (opusFrames) assert.deepEqual(output, opusFrames);
  }
  assert.equal(boundary(opusFrame / 2n), 1n);
});

test('RFC 0008 · C90 estimates and proposed ZIP limit include different bytes', () => {
  assert.equal(90 * 60 * 44100 * 2 * 2, 952560000);
  assert.equal(90 * 60 * 160000 / 8, 108000000);
  for (const { payload, overhead, withinTrialLimit } of packageSizes) {
    assert.equal(payload + overhead <= 2 ** 31, withinTrialLimit);
  }
});
