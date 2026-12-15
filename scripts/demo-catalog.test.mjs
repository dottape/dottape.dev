import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { catalog } from '../apps/docs/registry/catalog.mjs';
import { refreshRegistry } from '../apps/docs/registry/monitor.mjs';
import { demos, nodes } from '../apps/docs/registry/pins.mjs';
import { communityDB } from './helpers/community-db.mjs';

const now = Date.parse('2026-12-15T12:00:00Z');
const minute = 60000;
const demo = demos[0];
const request = (query = '', method = 'GET') =>
  new Request('https://dottape.dev/api/registry/v1/catalog' + query, { method });

function setup(t) {
  const { db, DB } = communityDB(t);
  db.exec(readFileSync(new URL('./federation/catalog.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('./federation/managed.sql', import.meta.url), 'utf8'));
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const get = async query => {
    const response = await catalog(request(query), DB, now);
    assert.equal(response.status, 200);
    return response.json();
  };
  for (const { id, origin } of [...nodes, { id: 'hidden', origin: 'https://private.example' }]) {
    run(`INSERT INTO services (id,operator,purpose,origin,verified_until,health,sampled_at)
      VALUES (?, 'internal', 'node', ?, ?, 'ready', ?)`, id, origin, now + 1, now);
  }
  for (const { edition, archive, bytes, title } of [demo, {
    edition: 'f'.repeat(64), archive: 'e'.repeat(64), bytes: 42, title: 'Secret',
  }]) {
    run("INSERT INTO editions VALUES (?, ?, '0.1')", edition, title);
    run("INSERT INTO archives VALUES (?, ?, NULL, 'wav', ?, 0)", archive, edition, bytes);
    run("INSERT INTO tracks VALUES (?, 'A', 1, 'track-a', 'Opening')", edition);
    run("INSERT INTO tracks VALUES (?, 'B', 1, 'track-b', 'Closing')", edition);
    run(`INSERT INTO replicas (node,archive,grant_until,revision,checked_at)
      SELECT id, ?, ?, 'internal-revision', ? FROM services`, archive, now + 1, now);
    run("INSERT INTO parties VALUES (?, 'Robin Vale', NULL, 'reviewed')", edition);
    run("INSERT INTO credits VALUES (?, 'Robin Vale', 'writer', NULL, NULL, NULL)", edition);
  }
  return { run, DB, get };
}

test('demo catalog returns only pinned public locations and keeps track lists behind edition lookup', async t => {
  const { get } = setup(t);
  const result = await get();
  assert.deepEqual(result.nodes, nodes.map(({ id, origin }) => ({ id, origin, status: 'ready', sampledAt: now, authorizedUntil: new Date(now + 1).toISOString(), renewedAt: null })));
  assert.equal(result.editions.length, 1);
  const [entry] = result.editions;
  assert.equal(entry.digest, demo.edition);
  assert.equal(entry.trackCount, 2);
  assert.equal(entry.tracks, undefined);
  assert.equal(entry.editionCredits[0].party, 'Robin Vale');
  assert.deepEqual(entry.replicas, nodes.map(({ id, origin }) => ({ node: id, archive: demo.archive,
    bytes: demo.bytes, codec: 'wav', url: origin + '/tapes/' + demo.archive + '.tape', checkedAt: now })));
  assert.doesNotMatch(JSON.stringify(result), /hidden|private|internal|Secret|grant_until|analytics|challenge/);
  const details = await get('?edition=' + demo.edition);
  assert.deepEqual(details.editions[0].tracks.map(track => track.recording), ['track-a', 'track-b']);
  assert.deepEqual(details.editions[0].tracks[0].credits, []);
  assert.deepEqual((await get('?edition=' + 'f'.repeat(64))).editions, []);
  assert.deepEqual((await get('?node=hidden')).nodes, []);
});

test('exact filters preserve occurrence scope, including local credit IDs containing spaces', async t => {
  const { get, run } = setup(t);
  assert.equal((await get('?author=Robin%20Vale')).editions.length, 1);
  assert.equal((await get('?author=reviewed')).editions.length, 1);
  assert.equal((await get('?author=robin%20vale')).editions.length, 0);
  assert.equal((await get('?recording=track-b&author=reviewed')).editions.length, 0);
  assert.equal((await get('?recording=missing')).editions.length, 0);
  run("INSERT INTO credits VALUES (?, 'Robin Vale', 'vocals', NULL, 'B', 1)", demo.edition);
  const query = '?node=unstream&recording=track-b&author=reviewed&archive=' + demo.archive + '&edition=' + demo.edition;
  const [match] = (await get(query)).editions;
  assert.deepEqual(match.replicas.map(r => r.node), ['unstream']);
  assert.equal(match.tracks[1].credits[0].role, 'vocals');
  assert.equal((await get(query.replace('track-b', 'track-a'))).editions.length, 0);
  assert.equal((await get(query.replace(demo.archive, demos[1].archive))).editions.length, 0);
});

test('stale or future health, expired domains and unapproved origins cannot advertise a replica', async t => {
  for (const [field, value, status] of [
    ['sampled_at', now - 15 * minute, 'stale'], ['sampled_at', now + 1, 'stale'], ['sampled_at', null, 'stale'],
    ['health', 'degraded', 'degraded'], ['health', 'unreachable', 'unreachable'], ['verified_until', now, 'unverified'],
    ['origin', 'https://tapes.unstream.app.other.example', 'unverified'], ['purpose', 'embed', 'unverified'],
  ]) {
    const { get, run } = setup(t);
    run(`UPDATE services SET ${field}=? WHERE id='unstream'`, value);
    const result = await get();
    assert.equal(result.nodes.find(n => n.id === 'unstream').status, status);
    assert.deepEqual(result.editions[0].replicas.map(r => r.node), ['dottape']);
  }
});

test('withhold every location when grants, byte probes or pinned metadata no longer match', async t => {
  for (const [field, value] of [
    ['replicas SET checked_at', now - 120 * minute], ['replicas SET checked_at', now + 1],
    ['replicas SET checked_at', null], ['replicas SET grant_until', now],
    ['editions SET title', 'Changed'], ['editions SET version', '0.2'], ['archives SET codec', 'opus'],
    ['archives SET bytes', 1], ['archives SET representation', 'unexpected'],
  ]) {
    const { get, run } = setup(t);
    run(`UPDATE ${field}=?`, value);
    assert.deepEqual((await get('?edition=' + demo.edition)).editions, []);
  }
});

test('read-only public handler has no stale cache or SQL diagnostics and rejects ambiguous input', async t => {
  const { DB } = setup(t);
  for (const query of ['?author=', '?node=first&node=second', '?unknown=1', '?edition=a', '?archive=ABC', '?recording=..']) {
    assert.equal((await catalog(request(query), DB, now)).status, 400);
  }
  const head = await catalog(request('', 'HEAD'), DB, now);
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  assert.equal(head.headers.get('Cache-Control'), 'no-store');
  assert.equal((await catalog(request('', 'POST'), DB, now)).status, 405);
  for (const unavailable of [undefined, { prepare() { throw new Error('private SQL'); } }]) {
    const result = await catalog(request(), unavailable, now);
    assert.equal(result.status, 503);
    assert.deepEqual(await result.json(), { error: 'Catalog unavailable.' });
  }
});

test('only the pinned score groups its repeated segments and preserves both side positions', async t => {
  const { get, run } = setup(t);
  const score = demos[2];
  run("INSERT INTO editions VALUES (?, ?, '0.1')", score.edition, score.title);
  run("INSERT INTO archives VALUES (?, ?, NULL, 'wav', ?, 0)", score.archive, score.edition, score.bytes);
  run("INSERT INTO replicas VALUES ('unstream', ?, ?, NULL, 'score', ?)", score.archive, now + 1, now);
  for (const side of ['A','B']) for (let i = 1; i <= 360; i++) {
    run('INSERT INTO tracks VALUES (?, ?, ?, ?, ?)', score.edition, side, i, side + i, 'Part ' + Math.ceil(i / 40));
  }
  const [detail] = (await get('?edition=' + score.edition)).editions;
  assert.equal(detail.occurrenceCount, 720);
  assert.equal(detail.trackCount, 18);
  assert.equal(detail.tracks.length, 18);
  assert.equal(detail.tracks[9].side, 'B');
  assert.equal(detail.tracks[9].position, 1);
  assert.equal(detail.tracks[9].segments[39].recording, 'B40');
});

function mockReplica(mode, seen) {
  const bytes = readFileSync('examples/harbour-lights/harbour-lights.tape');
  return async (url, options) => {
    const { origin, pathname } = new URL(url);
    assert.ok(nodes.some(node => node.origin === origin));
    seen.push(origin);
    assert.equal(options.redirect, 'manual');
    assert.equal(options.credentials, 'omit');
    if (mode === 'offline') throw new Error('Offline.');
    if (pathname === '/healthz') return Response.json({ ok: true });
    if (pathname === '/readyz') return Response.json({ ready: true });
    if (pathname === '/metrics') return new Response('dottape_node_live 1\ndottape_node_ready 1\n');
    assert.equal(pathname, '/tapes/' + demo.archive + '.tape');
    if (mode === 'withdrawn') return new Response(null, { status: 404 });
    if (options.headers.Range) return new Response(bytes.slice(-32), {
      status: 206, headers: { ETag: '"' + demo.archive + '"',
        'Content-Range': 'bytes ' + (bytes.length - 32) + '-' + (bytes.length - 1) + '/' + bytes.length },
    });
    if (mode === 'corrupt') bytes[1] = 0;
    return new Response(bytes);
  };
}

test('cron checks only approved origins and active grants, suppresses failed probes, and rechecks hashes', async t => {
  const { get, run, DB } = setup(t);
  run("UPDATE services SET origin='https://invalid.example' WHERE id='unstream'");
  run('UPDATE replicas SET checked_at=NULL');
  const seen = [];
  for (const [mode, available] of [['corrupt',0],['ok',1],['withdrawn',0],['ok',1],['offline',0]]) {
    await refreshRegistry(DB, mockReplica(mode, seen), now);
    assert.equal((await get()).editions.length, available, mode);
  }
  assert.deepEqual([...new Set(seen)], [nodes[0].origin]);
  run('UPDATE replicas SET grant_until=?', now);
  await refreshRegistry(DB, mockReplica('ok', seen), now);
  assert.equal((await get()).editions.length, 0);
});

test('a concurrent revocation cannot be reversed by a late network probe', async t => {
  const { DB, run, get } = setup(t);
  const online = mockReplica('ok', []);
  await refreshRegistry(DB, (url, options) => {
    if (url.includes('/tapes/')) run('DELETE FROM replicas');
    return online(url, options);
  }, now);
  assert.equal((await get()).editions.length, 0);
});
