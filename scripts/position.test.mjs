import test from 'node:test';
import assert from 'node:assert/strict';
import { readPosition, savePosition } from '../apps/docs/src/tape/position.ts';

function useStorage(t, storage) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
}

test('DT-11 · store only the local position, isolate editions and reopen paused', async t => {
  const values = new Map();
  useStorage(t, {
    setItem(key, value) { values.set(key, value); },
    getItem(key) { return values.get(key) ?? null; },
  });
  const point = { side: 1, positionMs: 1200000, reverse: true };
  savePosition('edition-one', { ...point, playing: true, autoReverse: true, title: 'Private' });
  assert.deepEqual(JSON.parse([...values.values()][0]), point);
  const reopened = await import('../apps/docs/src/tape/position.ts?reopen');
  assert.deepEqual(reopened.readPosition('edition-one', 1800000), point);
  assert.equal(reopened.readPosition('edition-two', 1800000), undefined);
  assert.equal(reopened.readPosition('edition-one', 900000), undefined);
  values.set('dottape.position.edition-one', 'invalid');
  assert.equal(reopened.readPosition('edition-one', 1800000), undefined);
});

test('blocked storage keeps resume available within the current page', t => {
  useStorage(t, {
    setItem() { throw new Error('Unavailable'); },
    getItem() { throw new Error('Unavailable'); },
  });
  assert.equal(readPosition('new', 900000), undefined);
  const head = { side: 0, positionMs: 1337, reverse: false };
  savePosition('new', head);
  assert.deepEqual(readPosition('new', 900000), head);
});
