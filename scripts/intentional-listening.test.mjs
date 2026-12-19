import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createListeningEngine, completionPolicyVersion } from '../analytics/intentional-listening-engine.mjs';

const vectors = JSON.parse(readFileSync('analytics/listening-fixtures.json', 'utf8'));
const segment = (sequence, from, to, naturalEnd = false) => ({
  type: 'rendered', side: 'A', sequence, from, to, naturalEnd,
});

for (const vector of vectors.cases) {
  test(vector.name, () => {
    assert.equal(vectors.completionPolicyVersion, completionPolicyVersion);
    const observer = createListeningEngine(vector.lengths);
    assert.deepEqual(vector.inputs.flatMap(observer.observe), vector.events);
    assert.deepEqual(observer.snapshot(), vector.snapshot);
  });
}

test('one frame below threshold, filling a gap and a second natural end', () => {
  const { observe, snapshot } = createListeningEngine({ A: 100, B: 0 });
  assert.ok(!observe(segment(1, 11, 100, true)).includes('side_a_completed'));
  assert.deepEqual(observe(segment(2, 0, 5)), ['listening_coverage_90']);
  assert.deepEqual(observe(segment(3, 5, 15)), ['listening_coverage_100']);
  assert.equal(snapshot().completedA, false);
  assert.deepEqual(observe(segment(4, 99, 100, true)), ['side_a_completed', 'tape_completed']);
  assert.deepEqual(observe(segment(5, 0, 100, true)), []);
  assert.equal(snapshot().playedFrames, 205);
  assert.equal(snapshot().coveredA, 100);
});

test('reject invalid programme lengths, spans, stale notifications and synthetic end', () => {
  for (const A of [0, -1, 1.1, NaN, 45 * 60 * 48000 + 1]) {
    assert.throws(() => createListeningEngine({ A, B: 0 }), RangeError);
  }
  const { observe, snapshot } = createListeningEngine({ A: 100, B: 0 });
  for (const input of [null, segment(-1, 0, 100), segment(1, -1, 10), segment(2, 0, 101),
    segment(3, 30, 20), segment(4, 0.1, 100), segment(5, 0, 90, true),
    segment(6, 100, 100, true), segment(7, 0, 100, 'true'), { ...segment(8, 0, 100), side: 'C' },
    { sequence: 9, type: 'ended' }, segment(8, 0, 100, true)]) {
    assert.deepEqual(observe(input), []);
  }
  assert.equal(snapshot().playedFrames, 0);
});

test('same region replayed five times reaches 300 seconds but only one fifth coverage', () => {
  const minute = 60 * 48000;
  const { observe, snapshot } = createListeningEngine({ A: minute * 5, B: 0 });
  const events = Array.from({ length: 5 }, (_, i) => segment(i, 0, minute)).flatMap(observe);
  assert.deepEqual(events, ['playback_started', 'side_a_started', 'engaged_playback_60s', 'engaged_playback_300s']);
  assert.equal(snapshot().coveredA, minute);
});

test('reinsert starts a fresh observation, without transferring coverage or milestones', () => {
  const lengths = { A: 10, B: 10 };
  const old = createListeningEngine(lengths);
  old.observe(segment(0, 0, 9));
  old.close();
  assert.deepEqual(old.observe(segment(1, 9, 10, true)), []);
  const fresh = createListeningEngine(lengths);
  assert.deepEqual(fresh.observe(segment(0, 9, 10, true)), ['playback_started', 'side_a_started']);
  assert.equal(fresh.snapshot().coveredA, 1);
});

test('fragmentation limit abandons observation without inventing coverage', () => {
  const observer = createListeningEngine({ A: 4000, B: 0 });
  for (let i = 0; i < 1024; i++) observer.observe(segment(i, i * 2, i * 2 + 1));
  assert.equal(observer.snapshot().coveredA, 1024);
  assert.deepEqual(observer.observe(segment(1024, 3000, 3001)), []);
  assert.equal(observer.snapshot().active, false);
  assert.deepEqual(observer.observe(segment(1025, 0, 4000, true)), []);
});
