// Read-only release check. Verify public links independently of stored probe timestamps.
import assert from 'node:assert/strict';
import { demos, nodes } from '../../apps/docs/registry/pins.mjs';
import { checkReplica, health } from './probe.mjs';

const origin = process.argv[2] ?? 'https://dottape.dev';
if (origin !== 'https://dottape.dev' && !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) throw new Error('Invalid origin.');
const url = origin + '/api/registry/v1/catalog';
const options = { redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(90000) };
async function catalog(params = {}) {
  const response = await fetch(url + '?' + new URLSearchParams(params), options);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  return response.json();
}
const summary = await catalog();
assert.equal(summary.nodes.length, nodes.length);
assert.equal(summary.editions.length, demos.length);
for (const node of nodes) {
  const current = summary.nodes.find(n => n.id === node.id);
  assert.equal(current.origin, node.origin);
  assert.equal(current.status, 'ready');
  assert.equal(await health(fetch, node.origin), 'ready');
  console.log(node.id, 'ready, observed at', new Date(current.sampledAt).toISOString());
  for (const path of ['/.well-known/dottape-verification.txt', '/tapes/' + '0'.repeat(64) + '.tape',
    '/public/' + demos[0].archive + '.tape']) {
    const response = await fetch(node.origin + path, { ...options, method: 'HEAD' });
    assert.equal(response.status, 404, path);
  }
  assert.equal((await catalog({ node: node.id })).editions.length, demos.length);
}
for (const demo of demos) {
  const entry = summary.editions.find(e => e.digest === demo.edition);
  assert.equal(entry.replicas.length, nodes.length);
  const detail = await catalog({ edition: demo.edition });
  assert.equal(detail.editions.length, 1);
  const { tracks } = detail.editions[0];
  assert.equal(tracks.length, demo.segmentsPerTrack ? 18 : 2);
  assert.equal(tracks.length, entry.trackCount);
  for (const node of nodes) {
    const location = entry.replicas.find(r => r.node === node.id);
    assert.equal(location.url, node.origin + '/tapes/' + demo.archive + '.tape');
    assert.equal(location.bytes, demo.bytes);
    await checkReplica(fetch, { ...demo, origin: node.origin });
  }
  console.log(entry.title, entry.profile, tracks.length, 'tracks, verified both replicas');
}
assert.equal((await catalog({ author: 'Robin Vale' })).editions[0].digest, demos[1].edition);
assert.equal((await catalog({ recording: 'leaving' })).editions.length > 0, true);
assert.equal((await catalog({ archive: '0'.repeat(64) })).editions.length, 0);
