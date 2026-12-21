import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { demos } from '../apps/docs/registry/pins.mjs';
import { publicMatch } from '../apps/docs/src/tape/public-match.ts';

const pin = demos.find(d => d.profile === 'self-contained');
const file = new Blob([await readFile('examples/harbour-lights/harbour-lights.tape')]);
const catalog = { editions: [{ digest: pin.edition, replicas: [{ archive: pin.archive, bytes: file.size }] }] };

test('only an exact local public archive permits a fixed, credential-free catalog lookup', async t => {
  const { signal } = new AbortController();
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (...args) => {
    calls.push(args);
    return Response.json(catalog);
  });
  const changed = new Blob(['X', file.slice(1)]);
  assert.equal(await publicMatch(changed, pin.edition, signal), undefined);
  assert.equal(await publicMatch(file, 'unknown', signal), undefined);
  assert.equal(await publicMatch({ size: 12 }, pin.edition, signal), undefined);
  assert.equal(calls.length, 0);
  assert.equal(await publicMatch(file, pin.edition, signal), pin.edition);
  assert.deepEqual(calls, [['https://api.dottape.dev/api/registry/v1/catalog', {
    credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', cache: 'no-store', signal,
  }]]);
});

test('missing, stale, withdrawn and mismatched public replicas leave the report local', async t => {
  const controller = new AbortController();
  const { signal } = controller;
  const entry = catalog.editions[0];
  const mock = t.mock.method(globalThis, 'fetch', async () => { throw new Error('offline'); });
  assert.equal(await publicMatch(file, pin.edition, signal), undefined);
  for (const editions of [[], [{ ...entry, replicas: [] }], [{ ...entry, digest: 'other' }],
    [{ ...entry, replicas: [{ archive: pin.archive, bytes: 42 }] }],
    [{ ...entry, replicas: [{ archive: 'other', bytes: file.size }] }]]) {
    mock.mock.mockImplementation(async () => Response.json({ editions }));
    assert.equal(await publicMatch(file, pin.edition, signal), undefined);
  }
  mock.mock.mockImplementation(async () => { controller.abort(); return Response.json(catalog); });
  assert.equal(await publicMatch(file, pin.edition, signal), undefined);
});
