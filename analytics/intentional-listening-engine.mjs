// Optional local observer. Only the transport can attest a contiguous span
// rendered at normal speed. Never interpolate from position or a UI clock.
export const completionPolicyVersion = 1;
const rate = 48000;
const maxFrames = 45 * 60 * rate;
const maxRanges = 1024;

function newSide(length) {
  if (!Number.isSafeInteger(length) || length < 0 || length > maxFrames) {
    throw new RangeError('Invalid side length');
  }
  return { length, ranges: [], covered: 0, completed: false };
}

// The union stays sorted and disjoint. Adjacent spans coalesce too.
function cover(side, from, to) {
  const ranges = side.ranges;
  let first = ranges.length;
  while (first && ranges[first - 1][1] >= from) first--;
  let after = first;
  while (after < ranges.length && ranges[after][0] <= to) {
    const [start, end] = ranges[after++];
    from = Math.min(from, start);
    to = Math.max(to, end);
    side.covered -= end - start;
  }
  if (first === after && ranges.length === maxRanges) return false;
  ranges.splice(first, after - first, [from, to]);
  side.covered += to - from;
  return true;
}

export function createListeningEngine({ A, B }) {
  const sides = { A: newSide(A), B: newSide(B) };
  const playable = Object.values(sides).filter(side => side.length);
  if (!playable.length) throw new RangeError('Empty programme');
  const emitted = new Set();
  let sequence = -1, playedFrames = 0, active = true;

  function close() {
    active = false;
    emitted.clear();
    playedFrames = 0;
    for (const side of playable) {
      side.ranges.length = side.covered = 0;
      side.completed = false;
    }
  }

  function observe(input) {
    if (!active || !Number.isSafeInteger(input?.sequence) || input.sequence <= sequence) return [];
    sequence = input.sequence;
    if (input.type === 'eject') close();
    if (input.type !== 'rendered') return [];
    const { side: key, from, to, naturalEnd = false } = input;
    if (key !== 'A' && key !== 'B') return [];
    const side = sides[key];
    if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from < 0 || to <= from ||
        to > side.length || typeof naturalEnd !== 'boolean' || (naturalEnd && to !== side.length)) return [];
    if (!Number.isSafeInteger(playedFrames + (to - from)) || !cover(side, from, to)) {
      close();
      return [];
    }

    playedFrames += to - from;
    const events = [];
    function once(event) {
      if (!emitted.has(event)) {
        events.push(event);
        emitted.add(event);
      }
    }
    const prefix = 'side_' + key.toLowerCase();
    once('playback_started');
    once(prefix + '_started');
    for (const seconds of [60, 300]) {
      if (playedFrames >= seconds * rate) once('engaged_playback_' + seconds + 's');
    }
    const covered = sides.A.covered + sides.B.covered;
    for (const percent of [25, 50, 75, 90, 100]) {
      if (covered * 100 >= (A + B) * percent) once('listening_coverage_' + percent);
    }
    if (naturalEnd && side.covered * 10 >= side.length * 9) {
      side.completed = true;
      once(prefix + '_completed');
      if (playable.every(s => s.completed)) once('tape_completed');
    }
    return events;
  }

  // Local diagnostics for conformance tests. Never serialize into telemetry.
  function snapshot() {
    return { active, playedFrames, coveredA: sides.A.covered, coveredB: sides.B.covered,
      completedA: sides.A.completed, completedB: sides.B.completed };
  }
  return { observe, close, snapshot };
}
