import test from 'node:test';
import assert from 'node:assert/strict';
import { createPositionStore } from '../apps/docs/src/tape/position.ts';

function useStorage(t, storage) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
}

test('DT-11 · store only the local position, isolate editions and reopen paused', t => {
  const { savePosition } = createPositionStore('personal');
  const values = new Map();
  useStorage(t, {
    setItem(key, value) { values.set(key, value); },
    getItem(key) { return values.get(key) ?? null; },
  });
  const point = { side: 1, positionMs: 1200000, reverse: true };
  savePosition('edition-one', { ...point, playing: true, autoReverse: true, title: 'Private' });
  assert.deepEqual(JSON.parse([...values.values()][0]), point);
  const reopened = createPositionStore('personal');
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
  const { readPosition, savePosition } = createPositionStore('personal');
  assert.equal(readPosition('new', 900000), undefined);
  const head = { side: 0, positionMs: 1337, reverse: false };
  savePosition('new', head);
  assert.deepEqual(readPosition('new', 900000), head);
});

test('guest resumes only within one page without touching personal storage', t => {
  const personal = { side: 1, positionMs: 234, reverse: true };
  const guest = { side: 0, positionMs: 123, reverse: false };
  const values = new Map();
  let accesses = 0;
  useStorage(t, {
    setItem(key, value) { values.set(key, value); },
    getItem(key) { return values.get(key) ?? null; },
  });
  const owner = createPositionStore('personal');
  owner.savePosition('shared', personal);
  assert.equal(values.get('dottape.position.shared'), JSON.stringify(personal));
  const storage = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, get() { accesses++; return storage; },
  });
  const page = createPositionStore('guest');
  assert.equal(page.readPosition('shared', 1000), undefined);
  page.savePosition('shared', { ...guest, title: 'Private' });
  assert.deepEqual(page.readPosition('shared', 1000), guest);
  assert.equal(page.readPosition('different', 1000), undefined);
  assert.equal(page.readPosition('shared', 100), undefined);
  assert.equal(createPositionStore('guest').readPosition('shared', 1000), undefined);
  assert.equal(accesses, 0);
  assert.deepEqual(owner.readPosition('shared', 1000), personal);
  assert.deepEqual(createPositionStore('personal').readPosition('shared', 1000), personal);
});
