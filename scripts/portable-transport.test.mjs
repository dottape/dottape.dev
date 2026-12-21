import assert from 'node:assert/strict';
import test from 'node:test';
import { PortableTransport } from '../apps/docs/src/tape/portable-transport.ts';

function setup(t, initial, codec = 'opus') {
  const sources = new Map();
  const states = [];
  const errors = [];
  let tick;
  let now = 0;
  let media;
  class MockAudio {
    constructor(src) { media = this; if (src !== undefined) this.src = src; }
    currentTime = 0;
    paused = true;
    ended = false;
    error = null;
    play() { this.paused = false; return Promise.resolve(); }
    pause() { this.paused = true; }
    removeAttribute(attr) { assert.equal(attr, 'src'); delete this.src; }
    load() { this.currentTime = 0; this.ended = false; this.error = null; }
    finish() { this.ended = true; this.onended(); }
  }
  const original = globalThis.Audio;
  globalThis.Audio = MockAudio;
  t.after(() => {
    if (original === undefined) delete globalThis.Audio;
    else globalThis.Audio = original;
  });
  t.mock.method(performance, 'now', () => now);
  t.mock.method(globalThis, 'setInterval', fn => { tick = fn; return 123; });
  t.mock.method(globalThis, 'clearInterval', () => { tick = undefined; });
  t.mock.method(URL, 'createObjectURL', blob => {
    const url = 'blob:' + states.length;
    sources.set(url, blob);
    return url;
  });
  t.mock.method(URL, 'revokeObjectURL', url => { assert.ok(sources.delete(url)); });
  const a = { durationMs: 300, asset: 'a' };
  const b = { durationMs: 500, asset: 'b' };
  const bytes = new Uint8Array([0, 1, 2, 0]);
  const audio = new Map([['a', bytes.subarray(1, 3)], ['b', bytes]]);
  const transport = new PortableTransport([{ items: [a, b] }, { items: [b, b] }],
    audio, state => states.push(state), error => errors.push(error), 1000, initial, codec);
  t.after(() => {
    transport.destroy();
    assert.equal(tick, undefined);
    assert.equal(sources.size, 0);
  });
  return { transport, sources, states, errors, audio, get media() { return media; },
    get state() { return states.at(-1); }, advance(ms = 0) { now += ms; tick?.(); } };
}

test('native recording clock, playback order and silent tail precede a single automatic turn', async t => {
  const p = setup(t);
  p.transport.setAutoReverse(true);
  p.transport.setVolume(0.45);
  await p.transport.play();
  assert.equal(p.media.volume, 0.45);
  const blob = p.sources.get(p.media.src);
  assert.equal(blob.type, 'audio/ogg; codecs=opus');
  assert.deepEqual(await blob.bytes(), new Uint8Array([1, 2]));
  p.advance(400);
  assert.equal(p.state.positionMs, 0);
  p.media.currentTime = 0.3;
  p.advance();
  assert.equal(p.state.index, 0);
  p.media.finish();
  assert.equal(p.state.positionMs, 300);
  assert.equal(p.state.index, 1);
  assert.equal(p.sources.size, 1);
  p.media.finish();
  assert.equal(p.sources.size, 0);
  assert.equal(p.state.index, -1);
  p.advance(199);
  assert.equal(p.state.positionMs, 999);
  p.advance(1);
  assert.equal(p.state.side, 1);
  assert.equal(p.state.positionMs, 0);
  assert.equal(p.state.autoReverse, false);
  p.media.finish();
  p.media.finish();
  assert.equal(p.state.ended, true);
  assert.equal(p.state.playing, false);
  assert.equal(p.state.positionMs, 1000);
  await p.transport.play();
  assert.equal(p.sources.size, 0);
});

test('restore FLAC forward, pause at native offset, flip and wind while paused', async t => {
  const p = setup(t, { side: 1, positionMs: 550, reverse: true }, 'flac');
  p.transport.setReverse(true);
  assert.equal(p.state.reverse, false);
  assert.equal(p.state.playing, false);
  await p.transport.play();
  assert.equal(p.sources.get(p.media.src).type, 'audio/flac');
  p.media.onloadedmetadata();
  assert.equal(p.media.currentTime, .05);
  p.media.currentTime = .2;
  p.transport.pause();
  assert.equal(p.state.positionMs, 700);
  assert.equal(p.media.paused, true);
  p.transport.selectSide(0);
  assert.equal(p.state.positionMs, 300);
  assert.equal(p.state.index, 1);
  p.transport.wind(550);
  assert.equal(p.state.index, -1);
  await p.transport.play();
  p.advance(50);
  p.transport.pause();
  p.advance(1000);
  assert.equal(p.state.positionMs, 900);
  p.transport.wind(-5000);
  assert.equal(p.state.positionMs, 0);
  assert.equal(p.state.playing, false);
});

test('stale events and a rejected pending play cannot affect a new recording or destroyed transport', async t => {
  const p = setup(t);
  await p.transport.play();
  p.transport.pause();
  const pending = Promise.withResolvers();
  p.media.play = () => pending.promise;
  const play = p.transport.play();
  const { onended, onerror, onloadedmetadata } = p.media;
  p.transport.wind(400);
  p.media.play = () => Promise.resolve();
  await p.transport.play();
  pending.reject(new Error('private data'));
  await play;
  p.media.ended = true;
  p.media.error = {};
  onended();
  onerror();
  onloadedmetadata();
  assert.equal(p.state.positionMs, 400);
  assert.equal(p.state.playing, true);
  assert.deepEqual(p.errors, []);
  p.transport.destroy();
  const total = p.states.length;
  await p.transport.play();
  p.advance(1000);
  assert.equal(p.states.length, total);
  assert.equal(p.media.paused, true);
});

test('media errors, missing recordings and play rejection stop safely without disclosing details', async t => {
  const p = setup(t);
  await p.transport.play();
  p.media.error = { message: 'private data' };
  p.media.onerror();
  assert.equal(p.state.playing, false);
  p.media.play = async () => { throw new Error('private data'); };
  await p.transport.play();
  p.audio.clear();
  await p.transport.play();
  assert.equal(p.errors.length, 3);
  assert.ok(p.errors.every(message => !message.includes('private data')));
  assert.equal(p.sources.size, 0);
  assert.equal(p.state.playing, false);
});

test('a system pause stops the transport without advancing past the last audible position', async t => {
  const p = setup(t);
  await p.transport.play();
  p.media.currentTime = .15;
  p.media.paused = true;
  p.media.onpause();
  p.advance(500);
  assert.equal(p.state.positionMs, 150);
  assert.equal(p.state.playing, false);
  assert.equal(p.sources.size, 0);
});
