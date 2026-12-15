import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { registry } from './federation/registry.mjs';
import { localTransport } from './federation/probe.mjs';
import { portable } from './helpers/public-tape.mjs';
import { sha } from './v02/model.mjs';
import { openAnalytics } from '../apps/docs/analytics.mjs';
import worker from '../apps/docs/worker.mjs';

const original = readFileSync('examples/harbour-lights/harbour-lights.tape');
const unstream = { id: 'unstream', operator: 'unstream', purpose: 'node', origin: 'https://tapes.unstream.app' };
const second = { id: 'label', operator: 'label', purpose: 'node', origin: 'https://tapes.label.example' };
const week = '2026-12-07';
const start = Date.parse(week + 'T00:00:00Z');

function setup(t, bytes = original, alternatives = []) {
  const challenge = new Map();
  const archive = sha(bytes);
  const files = new Map([bytes, ...alternatives].map(file => ['/tapes/' + sha(file) + '.tape', file]));
  const grant = { visibility: 'public', published: true, host: true, index: true, download: true,
    archive, node: unstream.id, until: start + 10 * 86400000 };
  const state = { now: start + 8 * 86400000, mode: 'ok' };
  const transport = async (url, options) => {
    const { origin, pathname } = new URL(url);
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'manual');
    if (state.mode === 'offline') throw new Error('Offline.');
    if (pathname === '/.well-known/dottape-verification.txt') return new Response(challenge.get(origin));
    if (pathname === '/.well-known/dottape-node.json') return Response.json({
      profile: 'dottape-public-replica-experimental', ranges: 'bytes', privateDelivery: false,
      download: state.mode === 'redirect' ? 'https://other.example/file' : '/tapes/{sha256}.tape',
      telemetry: { health: '/healthz', ready: '/readyz', metrics: '/metrics', format: 'prometheus-0.0.4' },
    });
    if (pathname === '/healthz') return Response.json({ ok: true });
    if (pathname === '/readyz') return Response.json({ ready: true });
    if (pathname === '/metrics') return new Response('dottape_node_live 1\ndottape_node_ready ' + (state.mode === 'down' ? 0 : 1) + '\n');
    const file = files.get(pathname);
    assert.ok(file, 'Unexpected archive request');
    if (options.headers.Range) {
      const first = file.length - 32;
      assert.equal(options.headers.Range, 'bytes=' + first + '-');
      return new Response(file.slice(first), { status: 206, headers: {
        'Content-Range': state.mode === 'range' ? 'bytes */0' : 'bytes ' + first + '-' + (file.length - 1) + '/' + file.length,
      } });
    }
    if (state.mode === 'corrupt') return new Response(Buffer.alloc(file.length));
    if (state.mode === 'withdraw') db.withdraw(unstream.id, archive);
    return new Response(file);
  };
  const db = registry({ transport, clock: () => state.now });
  t.after(() => db.close());
  async function enroll(service = unstream) {
    challenge.set(service.origin, db.challenge(service));
    await db.verify(service.id);
  }
  async function admit(service = unstream, extra = {}) {
    await enroll(service);
    const edition = await db.publish(bytes, { ...grant, node: service.id, ...extra });
    assert.equal(await db.poll(service.id), 'ready');
    await db.probe(service.id, archive);
    return edition;
  }
  return { db, challenge, grant, enroll, admit, state };
}

test('origin approval is exact, purpose-specific, expiring and cannot be replayed', async t => {
  const { db, challenge, enroll, state } = setup(t);
  for (const origin of ['http://example.org','https://*.example.org','https://example.org:9000',
    'https://example.org/path','https://a@example.org','https://127.0.0.1']) {
    assert.throws(() => db.challenge({ ...unstream, origin }));
  }
  const value = db.challenge(unstream);
  challenge.set(second.origin, value);
  db.challenge(second);
  await assert.rejects(db.verify(second.id), /Wrong challenge/);
  challenge.set(unstream.origin, value);
  state.now += 900000;
  await assert.rejects(db.verify(unstream.id), /expired/);
  state.mode = 'redirect';
  await assert.rejects(enroll(), /Unsupported/);
  state.mode = 'ok';
  await enroll();
  await assert.rejects(db.verify(unstream.id), /expired/);
  assert.throws(() => db.challenge({ ...unstream, operator: 'other' }), /mismatch/);
  assert.deepEqual(db.embedOrigins(), []);
  await enroll({ ...second, purpose: 'embed', id: 'frame' });
  assert.deepEqual(db.embedOrigins(), [second.origin]);
  await assert.rejects(db.poll('frame'), /not authorized/);
  state.now += 31 * 86400000;
  assert.deepEqual(db.embedOrigins(), []);
  await assert.rejects(db.poll(unstream.id), /not authorized/);
  assert.throws(() => localTransport(second.origin, 1234)(unstream.origin + '/healthz'), /Unapproved/);
});

test('private, draft, mismatched and unlicensed releases never enter discovery', async t => {
  const { db, enroll, grant } = setup(t);
  await enroll();
  for (const extra of [{ visibility: 'private' }, { published: false }, { index: false },
    { download: false }, { host: false }, { until: 0 }, { archive: 'a'.repeat(64) }]) {
    await assert.rejects(db.publish(original, { ...grant, ...extra }), /cleared|archive/);
  }
  await assert.rejects(db.probe(unstream.id, grant.archive), /Missing/);
  assert.deepEqual(db.lookup(), []);
});

test('health, freshness and proof of bytes gate discovery independently on each operator', async t => {
  const { db, grant, enroll, state, admit } = setup(t);
  await enroll();
  const edition = await db.publish(original, grant);
  await db.poll(unstream.id);
  assert.equal(db.details(edition), null);
  await db.probe(unstream.id, grant.archive);
  assert.equal(db.details(edition).editionCredits.length, 2);
  assert.equal(db.lookup({ recording: 'leaving' }).length, 1);
  assert.equal(db.lookup({ archive: grant.archive }).length, 1);
  assert.equal(db.lookup({ author: 'artist-a' }).length, 0);
  db.linkProfile(edition, 'artist-a', 'author1');
  assert.equal(db.lookup({ author: 'author1' }).length, 1);
  assert.equal(db.lookup({ author: 'author1', recording: 'leaving' }).length, 0);
  await admit(second);
  assert.equal(db.lookup().length, 2);
  state.mode = 'down';
  assert.equal(await db.poll(unstream.id), 'degraded');
  assert.deepEqual(db.lookup().map(r => r.node), [second.id]);
  state.mode = 'offline';
  assert.equal(await db.poll(unstream.id), 'unreachable');
  state.mode = 'ok';
  state.now += 300000;
  assert.equal(db.lookup().length, 0);
  await db.poll(unstream.id);
  assert.equal(db.lookup().length, 1);
  state.now += 3600000;
  await db.poll(unstream.id);
  assert.equal(db.lookup().length, 0);
  await db.probe(unstream.id, grant.archive);
  assert.equal(db.lookup().length, 1);
  db.revoke(unstream.id);
  await enroll();
  await db.poll(unstream.id);
  assert.equal(db.lookup().length, 0);
});

test('corruption, incorrect ranges and concurrent withdrawal fail closed', async t => {
  const { db, grant, state, admit } = setup(t);
  await admit();
  for (const mode of ['corrupt', 'range', 'withdraw']) {
    state.mode = mode;
    await assert.rejects(db.probe(unstream.id, grant.archive), /mismatch|range|changed/);
    assert.equal(db.lookup().length, 0);
  }
  await assert.rejects(db.probe(unstream.id, grant.archive), /Missing/);
});

test('one edition can lose its Opus location without removing FLAC or duplicating credits', async t => {
  const opus = await portable(undefined, 'opus');
  const { db, grant, admit } = setup(t, await portable(), [opus]);
  const edition = await admit();
  assert.equal(await db.publish(opus, { ...grant, archive: sha(opus) }), edition);
  await db.probe(unstream.id, sha(opus));
  const details = db.details(edition);
  assert.equal(details.tracks[0].credits.length, 2);
  assert.equal(new Set(details.locations.map(r => r.representation)).size, 2);
  db.withdraw(unstream.id, sha(opus));
  assert.deepEqual(db.lookup({ edition }).map(r => r.codec), ['flac']);
});

test('analytics require a cleared period, public track and separately linked author', async t => {
  const { db, grant, admit, state } = setup(t, await portable());
  const edition = await admit();
  const report = { node: unstream.id, edition, position: 1, side: 'A', week, revision: 1, listens: 27 };
  const stats = () => openAnalytics([report], db.eligible, state.now);
  assert.deepEqual(stats(), []);
  await admit(unstream, { analyticsFrom: start + 1 });
  assert.deepEqual(stats(), []);
  await admit(unstream, { analyticsFrom: start });
  assert.deepEqual(stats().map(r => r.kind), ['edition', 'track']);
  db.linkProfile(edition, 'm', 'mira');
  assert.equal(db.lookup({ author: 'mira', recording: 'a' }).length, 1);
  assert.equal(db.details(edition).tracks[0].credits.length, 2);
  assert.equal(stats().find(r => r.kind === 'author').listens, 20);
  assert.deepEqual(openAnalytics([{ ...report, position: 2 }], db.eligible, state.now), []);
  db.withdraw(unstream.id, grant.archive);
  assert.deepEqual(stats(), []);
});

test('public endpoints expose only reviewed, unexpired aggregates in JSON and OpenMetrics', async () => {
  const rows = [{ kind: 'author', id: 'mira', week, listens: 20 }];
  const valid = { expiresAt: Date.now() + 60000, rows };
  const get = (path, snapshot, method = 'GET') => worker.fetch(
    new Request('https://dottape.dev/api/analytics/' + path, { method }), { ANALYTICS_SNAPSHOT: snapshot });
  assert.deepEqual(await (await get('weekly')).json(), { status: 'disabled', rows: [] });
  assert.deepEqual(await (await get('weekly', valid)).json(), { status: 'published', rows });
  const result = await get('metrics', valid);
  assert.match(result.headers.get('Content-Type'), /application\/openmetrics-text/);
  assert.match(await result.text(), /kind="author",id="mira".* 20\n# EOF\n/);
  assert.equal((await get('weekly', { ...valid, rows: [{ ...rows[0], private: true }] })).status, 503);
  assert.equal((await get('metrics', { ...valid, rows: [{ ...rows[0], listens: 19 }] })).status, 503);
  assert.equal((await get('weekly', { ...valid, expiresAt: 1 })).headers.get('X-DotTape-Analytics'), 'expired');
  assert.equal(await (await get('metrics', valid, 'HEAD')).text(), '');
  assert.equal((await get('weekly', valid, 'POST')).status, 405);
});
