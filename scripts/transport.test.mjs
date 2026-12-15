import assert from 'node:assert/strict';
import test from 'node:test';
import { TapeTransport } from '../apps/docs/src/tape/transport.ts';

const sides = [
  { items: [
    { kind: 'intro', durationMs: 200, asset: 'voice' },
    { kind: 'silence', durationMs: 250 },
    { kind: 'track', durationMs: 1000, asset: 'song' },
  ] },
  { items: [{ kind: 'silence', durationMs: 300 }] },
];

// Validated PCM16 bytes can be a view into a larger ZIP buffer.
function samples(ms, channels = 1) {
  const bytes = new Uint8Array(new ArrayBuffer(55 + ms * channels * 16), 11);
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  view.setUint16(22, channels, true);
  view.setUint32(24, 8000, true);
  for (let i = 0; i < ms * channels * 8; i++) view.setInt16(44 + 2 * i, i, true);
  return bytes;
}

function fractional(frames, rate = 48000) {
  const bytes = new Uint8Array(44 + frames * 2);
  const view = new DataView(bytes.buffer);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  for (let frame = 0; frame < frames; frame++) view.setInt16(44 + frame * 2, frame % 32768, true);
  return bytes;
}

function setup(t, { program = sides, audio = new Map([['voice', samples(200)], ['song', samples(1000, 2)]]),
  capacity = 1450, initial } = {}) {
  const sources = [];
  const errors = [];
  let state;
  const context = {
    currentTime: 0,
    resume: async () => {},
    close: async () => { context.closed = true; },
    gainNode: { gain: { value: 1 }, connect() {}, disconnect() {} },
    createGain() { return this.gainNode; },
    createBuffer(channels, frames, rate) {
      const data = Array.from({ length: channels }, () => new Float32Array(frames));
      return { data, rate, duration: frames / rate, getChannelData: channel => data[channel] };
    },
    createBufferSource() {
      const source = {
        connect() {}, disconnect() {},
        start(at, offset, duration) { Object.assign(this, {at, offset, duration}); },
        stop() { this.stopped = true; },
      };
      sources.push(source);
      return source;
    },
  };
  t.mock.timers.enable({ apis: ['setInterval'] });
  globalThis.AudioContext = class { constructor() { return context; } };
  const transport = new TapeTransport(program, audio, next => { state = next; }, error => errors.push(error), capacity, initial);
  t.after(() => {
    transport.destroy();
    delete globalThis.AudioContext;
  });
  return {
    transport, context, sources, errors,
    get state() { return state; },
    tick(seconds) { context.currentTime = seconds; t.mock.timers.tick(50); },
  };
}

for (const reverse of [false, true]) {
  test('fractional PCM durations preserve every frame and meet at the native boundary, reverse=' + reverse, async t => {
    const items = [{ asset: 'short', durationMs: 1000 }, { asset: 'long', durationMs: 1000 }];
    const f = setup(t, {
      program: [{ items }, sides[1]], capacity: 2000,
      audio: new Map([['short', fractional(47976)], ['long', fractional(48023)]]),
      initial: { side: 0, positionMs: reverse ? 2000 : 0, reverse },
    });
    await f.transport.play();
    const [first, second] = f.sources;
    for (const [source, frames] of [[first, reverse ? 48023 : 47976], [second, reverse ? 47976 : 48023]]) {
      const channel = source.buffer.data[0];
      assert.equal(channel.length, frames);
      assert.equal(channel[reverse ? 0 : frames - 1], ((frames - 1) % 32768) / 32768);
      assert.equal(source.duration, frames / 48000);
    }
    assert.ok(Math.abs(first.at + first.duration - second.at) < 1e-10);
    f.tick(second.at - 1 / 48000);
    assert.equal(f.state.index, reverse ? 1 : 0);
    f.tick(second.at);
    assert.equal(f.state.index, reverse ? 0 : 1);
    assert.equal(f.state.positionMs, 1000);
    f.tick(second.at + second.duration - 1 / 48000);
    assert.equal(f.state.ended, false);
    f.tick(second.at + second.duration);
    assert.equal(f.state.ended, true);
    assert.equal(f.state.positionMs, reverse ? 0 : 2000);
    f.transport.selectSide(1);
    assert.equal(f.state.positionMs, reverse ? 2000 : 0);
  });
}

test('a restored fractional recording crosses a decode window, a pause and the next clip without drift', async t => {
  const frames = 132319; // 3000.431 ms at 44.1 kHz.
  const program = [{ items: [
    { durationMs: 3000, asset: 'first' }, { durationMs: 123 },
    { durationMs: 1000, asset: 'second' },
  ] }, sides[1]];
  const f = setup(t, {
    program, capacity: 5000,
    audio: new Map([['first', fractional(frames, 44100)], ['second', fractional(48023)]]),
    initial: { side: 0, positionMs: 151, reverse: false },
  });
  assert.equal(f.state.positionMs, 151);
  await f.transport.play();
  const [a, b, c] = f.sources;
  const firstFrame = Math.round(151 * frames / 3000);
  assert.equal(a.buffer.data[0][0], firstFrame / 32768);
  assert.equal(a.buffer.data[0].length + b.buffer.data[0].length, frames - firstFrame);
  assert.ok(Math.abs(a.at + a.duration - b.at) < 1e-10);
  assert.ok(Math.abs(b.at + b.duration + 0.123 - c.at) < 1e-10);
  f.tick(c.at);
  assert.equal(f.state.positionMs, 3123);
  f.transport.selectSide(1);
  assert.equal(f.state.positionMs, 1877);
  f.transport.selectSide(0);
  assert.equal(f.state.positionMs, 3123);
});

test('side-local clock schedules intro, gap and stereo track, then stops until an explicit turn', async t => {
  const f = setup(t);
  const { transport, sources } = f;
  assert.deepEqual(f.state, { side: 0, index: 0, positionMs: 0, durationMs: 1450, playing: false, ended: false,
    reverse: false, autoReverse: false });
  transport.setVolume(0.35);
  await transport.play();
  assert.equal(f.context.gainNode.gain.value, 0.35);
  transport.setVolume(2);
  assert.equal(f.context.gainNode.gain.value, 1);
  assert.equal(sources.length, 2);
  assert.equal(sources[0].duration, 0.2);
  assert.ok(Math.abs(sources[1].at - sources[0].at - 0.45) < 1e-6);
  assert.equal(sources[1].buffer.data[1][0], 1 / 32768);
  f.tick(sources[0].at + 0.2);
  assert.equal(f.state.index, 1);
  f.tick(sources[0].at + 0.45);
  assert.equal(f.state.index, 2);
  f.tick(sources[0].at + 1.45);
  assert.deepEqual(f.state, { side: 0, index: 2, positionMs: 1450, durationMs: 1450, playing: false, ended: true,
    reverse: false, autoReverse: false });
  await transport.play();
  assert.equal(f.state.positionMs, 1450);
  assert.equal(f.state.playing, false);
  transport.selectSide(1);
  assert.equal(f.state.positionMs, 0);
  assert.equal(f.state.playing, false);
  assert.equal(f.state.side, 1);
  assert.ok(sources.every(source => source.stopped));
  await transport.play();
  f.tick(2);
  assert.equal(f.state.index, -1);
  assert.equal(f.state.playing, true);
  f.tick(3);
  assert.equal(f.state.ended, true);
  assert.equal(f.state.positionMs, 1450);
  assert.deepEqual(f.errors, []);
});

test('pause samples the audio clock, resume and relative winding preserve the correct PCM frame', async t => {
  const f = setup(t);
  const { transport, sources, context } = f;
  await transport.play();
  context.currentTime = sources[0].at + 0.55;
  transport.pause();
  assert.equal(f.state.positionMs, 550);
  assert.ok(sources.every(source => source.stopped));
  await transport.play();
  assert.equal(sources.at(-1).buffer.data[0][0], 1600 / 32768);
  context.currentTime += 0.125;
  transport.wind(-350);
  assert.equal(f.state.playing, false);
  assert.equal(f.state.positionMs, 300);
  assert.equal(f.state.index, 1);
  await transport.play();
  assert.ok(sources.at(-1).at >= context.currentTime + 0.15);
  transport.wind(5000);
  assert.equal(f.state.ended, true);
  assert.equal(f.state.playing, false);
  transport.wind(-5000);
  assert.equal(f.state.positionMs, 0);
  assert.equal(f.state.playing, false);
});

test('pending playback cannot leak audio or errors into another side or a replacement tape', async t => {
  const f = setup(t);
  const pending = Promise.withResolvers();
  f.context.resume = () => pending.promise;
  const first = f.transport.play();
  f.transport.selectSide(1);
  pending.reject(new Error('interrupted'));
  await first;
  assert.equal(f.state.side, 1);
  assert.deepEqual(f.errors, []);
  f.context.resume = async () => {};
  f.transport.selectSide(0);
  const restart = f.transport.play();
  f.transport.destroy();
  await restart;
  assert.equal(f.context.closed, true);
  assert.equal(f.sources.length, 0);
});

test('audio errors stop the clock and report a recoverable failure', async t => {
  const f = setup(t);
  f.context.resume = async () => { throw new Error('device unavailable'); };
  await f.transport.play();
  assert.equal(f.errors.length, 1);
  assert.equal(f.state.playing, false);
  assert.equal(f.sources.length, 0);
  f.context.resume = async () => {};
  await f.transport.play();
  assert.equal(f.state.playing, true);
});

test('long recordings schedule a bounded window without skipping after a timer stall', async t => {
  const f = setup(t, { program: [{ items: [{ durationMs: 30000, asset: 'long' }] }, sides[1]],
    audio: new Map([['long', samples(30000)]]), capacity: 30000 });
  await f.transport.play();
  assert.equal(f.sources.length, 2);
  f.tick(12);
  assert.equal(f.state.positionMs, 4000);
  assert.equal(f.sources[2].buffer.data[0][0], 32000 / 32768);
  assert.ok(f.sources[2].at >= 12);
});

test('one physical C60 head maps ten minutes on A to twenty on B and back', async t => {
  const f = setup(t, { capacity: 1_800_000 });
  await f.transport.play();
  f.transport.selectSide(0);
  assert.equal(f.state.playing, true);
  // Flip before the next timer tick. The clock has advanced into the unused tail.
  f.context.currentTime = f.sources[0].at + 600;
  f.transport.selectSide(1);
  assert.equal(f.state.positionMs, 1_200_000);
  assert.equal(f.state.index, -1);
  assert.equal(f.state.playing, false);
  assert.ok(f.sources.every(source => source.stopped));
  f.transport.selectSide(0);
  assert.equal(f.state.positionMs, 600_000);
  f.transport.wind(-600_000);
  f.transport.selectSide(1);
  assert.equal(f.state.ended, true);
  assert.equal(f.state.positionMs, 1_800_000);
  assert.equal('seek' in f.transport, false);
});

test('restore pauses at the saved side, direction and physical position, including blank tape', async t => {
  const f = setup(t, { initial: { side: 1, positionMs: 1200, reverse: true } });
  assert.equal(f.state.index, -1);
  assert.equal(f.state.playing, false);
  assert.equal(f.state.reverse, true);
  f.transport.wind(100);
  assert.equal(f.state.positionMs, 1300);
  f.transport.selectSide(0);
  assert.equal(f.state.positionMs, 150);
  await f.transport.play();
  assert.equal(f.sources[0].buffer.data[0][0], 1199 / 32768);
  f.context.currentTime = f.sources[0].at + 0.045;
  f.transport.destroy();
  assert.equal(f.state.positionMs, 105);
  assert.equal(f.state.playing, false);
});

for (const initial of [
  { side: 2, positionMs: 10, reverse: false },
  { side: 1, positionMs: -1, reverse: false },
  { side: 1, positionMs: 1451, reverse: true },
  { side: 1, positionMs: 2.5, reverse: false },
  { side: 1, positionMs: 25, reverse: 'true' },
]) {
  test('discard invalid stored position ' + JSON.stringify(initial), t => {
    const f = setup(t, { initial });
    assert.equal(f.state.positionMs, 0);
    assert.equal(f.state.side, 0);
    assert.equal(f.state.reverse, false);
  });
}

test('reverse traverses stereo frames, explicit silence and intro backwards without swapping channels', async t => {
  const f = setup(t);
  f.transport.wind(1450);
  f.transport.setReverse(true);
  f.transport.setAutoReverse(true);
  assert.equal(f.state.ended, false);
  await f.transport.play();
  const [song, intro] = f.sources;
  assert.equal(song.buffer.data[0][0], 15998 / 32768);
  assert.equal(song.buffer.data[1][0], 15999 / 32768);
  assert.equal(song.buffer.data[0].at(-1), 0);
  assert.equal(song.buffer.data[1].at(-1), 1 / 32768);
  assert.equal(intro.buffer.data[0][0], 1599 / 32768);
  assert.equal(intro.at - song.at, 1.25);
  f.tick(song.at + 1);
  assert.equal(f.state.positionMs, 450);
  assert.equal(f.state.index, 1);
  f.tick(song.at + 1.25);
  assert.equal(f.state.index, 0);
  f.tick(song.at + 1.45);
  assert.equal(f.state.positionMs, 0);
  assert.equal(f.state.ended, true);
  assert.equal(f.state.playing, false);
  assert.equal(f.state.side, 0);
  await f.transport.play();
  assert.equal(f.sources.length, 2);
});

test('reversing a running tape changes direction at the current frame and cancels pending buffers', async t => {
  const f = setup(t);
  await f.transport.play();
  f.context.currentTime = f.sources[0].at + 0.55;
  f.transport.setReverse(true);
  await Promise.resolve();
  assert.equal(f.state.positionMs, 550);
  assert.equal(f.state.playing, true);
  assert.ok(f.sources.slice(0, 2).every(source => source.stopped));
  assert.equal(f.sources[2].buffer.data[0][0], 1598 / 32768);
  f.context.currentTime = f.sources[2].at + 0.05;
  f.transport.setReverse(false);
  await Promise.resolve();
  assert.equal(f.state.positionMs, 500);
  assert.equal(f.sources.at(-1).buffer.data[0][0], 800 / 32768);
});

test('auto-reverse crosses the physical end once, after blank tape, and plays the other side forward', async t => {
  const f = setup(t, { capacity: 3000, program: [sides[0], sides[0]] });
  f.transport.setAutoReverse(true);
  await f.transport.play();
  f.tick(f.sources[0].at + 1.6);
  assert.equal(f.state.index, -1);
  assert.equal(f.state.side, 0);
  f.tick(f.sources[0].at + 3);
  await Promise.resolve();
  assert.equal(f.state.side, 1);
  assert.equal(f.state.autoReverse, false);
  assert.equal(f.state.positionMs, 0);
  assert.equal(f.state.playing, true);
  assert.equal(f.sources[2].buffer.data[0][0], 0);
  f.tick(f.sources[2].at + 3);
  assert.equal(f.state.side, 1);
  assert.equal(f.state.ended, true);
  assert.equal(f.state.playing, false);
});

test('winding to the end does not trigger auto-reverse or let a pending resume leak sound', async t => {
  const f = setup(t);
  const pending = Promise.withResolvers();
  f.context.resume = () => pending.promise;
  f.transport.setAutoReverse(true);
  const play = f.transport.play();
  f.transport.wind(2000);
  pending.resolve();
  await play;
  assert.equal(f.sources.length, 0);
  assert.equal(f.state.side, 0);
  assert.equal(f.state.ended, true);
  assert.equal(f.state.playing, false);
});

test('reversed PCM windows meet without duplicated frames and recover after a stalled clock', async t => {
  const f = setup(t, { program: [{ items: [{ durationMs: 6000, asset: 'long' }] }, sides[1]],
    audio: new Map([['long', samples(6000)]]), capacity: 6000,
    initial: { side: 0, positionMs: 6000, reverse: true } });
  await f.transport.play();
  assert.equal(f.sources.length, 2);
  assert.equal(f.sources[0].buffer.data[0].at(-1), 32000 / 32768);
  assert.equal(f.sources[1].buffer.data[0][0], 31999 / 32768);
  f.tick(9);
  assert.equal(f.state.positionMs, 2000);
  assert.equal(f.sources[2].buffer.data[0][0], 15999 / 32768);
  assert.equal(f.sources[2].buffer.data[0].at(-1), 0);
});
