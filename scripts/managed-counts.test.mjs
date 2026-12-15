import { live, snapshot } from '../apps/docs/registry/live.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { communityDB } from './helpers/community-db.mjs';
import { collect, weekly, prune } from '../apps/docs/registry/counts.mjs';
import { refreshRegistry } from '../apps/docs/registry/monitor.mjs';
import { demos, nodes, players } from '../apps/docs/registry/pins.mjs';

const demo = demos[0];
const { archive, edition } = demo;
const key = 'a'.repeat(64);
const sign = (...parts) => createHmac('sha256', key).update(parts.join('\n')).digest('hex');
const now = Date.parse('2026-12-15T12:00Z');
const week = 604800000;
const origin = nodes[0].origin;
const browser = 'https://unstream.app';
const request = path => new Request('https://dottape.dev/api/analytics/' + path);
function setup(t) {
  const { db, DB } = communityDB(t);
  const schema = name => db.exec(readFileSync(new URL('./federation/' + name + '.sql', import.meta.url), 'utf8'));
  schema('catalog');
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  run("INSERT INTO editions VALUES (?, ?, '0.1')", edition, demo.title);
  run("INSERT INTO archives VALUES (?, ?, NULL, 'wav', ?, 0)", archive, edition, demo.bytes);
  run("INSERT INTO tracks VALUES (?, 'A', 1, 'a', 'First')", edition);
  for (const n of nodes) {
    run("INSERT INTO services VALUES (?, 'demo', 'node', ?, NULL, NULL, ?, 'ready', ?)", n.id, n.origin, now + 2 * week, now);
    run("INSERT INTO replicas VALUES (?, ?, ?, ?, 'v1', ?)", n.id, archive, now + 2 * week, now, now - 1);
  }
  schema('managed');
  schema('live');
  // Deterministic clock independent of the sqlite host.
  run('INSERT OR IGNORE INTO managed SELECT node,archive,revision,grant_until,grant_until,NULL FROM replicas');
  const env = { REGISTRY: DB, PLAY_LIMIT: { limit: async () => ({ success: true }) }, DOTTAPE_PROOF_KEY: key };
  const submit = (body, path = 'play', from = browser) => collect(new Request(request(path), {
    method: 'POST', headers: { Origin: from, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }), env, now).then(r => r.status);
  return { db, DB, env, run, submit };
}

test('plays require exact approved input and current authorization, aggregate immediately and publish exact closed weeks', async t => {
  const { db, DB, env, run, submit } = setup(t);
  const play = { archive, side: 'A', position: 1 };
  for (const extra of [{ archive: 'x' }, { side: 'C' }, { position: 2 }, { email: 'x' }, { player: 'unstream-web' }, { info: 'z'.repeat(600) }]) {
    assert.equal(await submit({ ...play, ...extra }), 400);
  }
  assert.equal(await submit(play, 'play', 'https://other.example'), 403);
  for (let i = 0; i < 19; i++) assert.equal(await submit(play), 204);
  const get = async date => (await weekly(request('weekly'), DB, date)).json();
  assert.deepEqual((await get(now + week)).rows.map(r => r.listens), [19,19]);
  for (let i = 0; i < 8; i++) assert.equal(await submit(play), 204);
  assert.deepEqual((await get(now)).rows, []);
  assert.equal(db.prepare('SELECT count(*) n FROM weekly_plays').get().n, 1);
  assert.deepEqual((await get(now + week)).rows.map(r => [r.kind,r.listens]), [['edition',27],['track',27]]);
  env.PLAY_LIMIT.limit = () => ({ success: false });
  assert.equal(await submit(play), 429);
  env.PLAY_LIMIT.limit = () => ({ success: true });
  run('UPDATE replicas SET analytics_from=NULL');
  assert.equal(await submit(play), 403);
  assert.deepEqual((await get(now + week)).rows, []);
  await prune(DB, now + week * 53);
  assert.equal(db.prepare('SELECT count(*) n FROM weekly_plays').get().n, 0);
});

test('delivery signatures bind the origin and archive, resist replay and expose only a separate exact gauge', async t => {
  const { db, DB, submit, run } = setup(t);
  const nonce = 'b'.repeat(64);
  const body = { origin, nonce, archive, time: now, signature: sign('dottape-delivery-v1', origin, archive, now, nonce) };
  for (const change of [{ signature: nonce }, { origin: nodes[1].origin }, { time: now - 70000 }]) {
    assert.equal(await submit({ ...body, ...change }, 'delivery'), 403);
  }
  assert.equal(await submit(body, 'delivery'), 204);
  assert.equal(await submit(body, 'delivery'), 409);
  assert.equal(db.prepare('SELECT downloads FROM weekly_downloads').get().downloads, 1);
  run("INSERT INTO weekly_downloads VALUES ('2026-12-14', ?, 'unstream', 26)", archive);
  const result = await (await weekly(request('weekly'), DB, now + week)).json();
  assert.deepEqual(result, { status: 'published', rows: [], downloads: [{ kind: 'edition', id: edition, week: '2026-12-14', downloads: 27 }] });
  assert.match(await (await weekly(request('metrics'), DB, now + week)).text(), /dottape_weekly_downloads\{.*\} 27/);
  await prune(DB, now + 120001);
  assert.equal(db.prepare('SELECT count(*) n FROM delivery_nonces').get().n, 0);
});

test('renewal requires a new challenge, healthy node and tagged full digest, preserving a revoked or shortened grant', async t => {
  const { db, DB, env, run } = setup(t);
  const bytes = readFileSync('examples/harbour-lights/harbour-lights.tape');
  let invalid = true;
  let revoke = false;
  const challenges = new Set();
  let probe;
  const transport = async (target, options) => {
    const url = new URL(target);
    if (url.pathname === '/healthz') return Response.json({ ok: true });
    if (url.pathname === '/readyz') return Response.json({ ready: true });
    if (url.pathname === '/metrics') return new Response('dottape_node_live 1\ndottape_node_ready 1\n');
    if (url.search) {
      const challenge = url.searchParams.get('challenge');
      challenges.add(challenge);
      return new Response(sign('dottape-node-proof-v1', invalid ? 'bad' : url.origin, challenge));
    }
    if (options.headers.Range) return new Response(bytes.slice(-32), {
      status: 206, headers: { ETag: '"' + archive + '"',
        'Content-Range': 'bytes ' + (bytes.length - 32) + '-' + (bytes.length - 1) + '/' + bytes.length },
    });
    probe = options.headers['X-DotTape-Probe'];
    if (revoke) run("UPDATE replicas SET grant_until=? WHERE node='dottape'", now + 2000);
    return new Response(bytes);
  };
  const read = () => db.prepare("SELECT * FROM replicas WHERE node='dottape'").get();
  await refreshRegistry(DB, transport, now, env);
  assert.equal(read().grant_until, now + 2 * week);
  invalid = false;
  await refreshRegistry(DB, transport, now + 1, env);
  assert.equal(probe, '1');
  assert.equal(challenges.size, 2);
  assert.equal(read().grant_until, now + 1 + 30 * 86400000);
  assert.equal(read().analytics_from, now);
  run('UPDATE managed SET renewed_at=NULL');
  revoke = true;
  await refreshRegistry(DB, transport, now + 2, env);
  assert.equal(read().grant_until, now + 2000);
});

test('first live play, complete transfer, explicit coauthors and duplicate reports across all views', async t => {
  const { DB, submit, run } = setup(t);
  for (const profile of ['mira', 'leo']) {
    run('INSERT INTO parties VALUES (?,?,?,?)', edition, profile, profile, profile);
    for (const role of ['writer','music']) {
      run("INSERT INTO credits VALUES (?,?,?,NULL,'A',1)", edition, profile, role);
    }
  }
  run("INSERT INTO parties VALUES (?, 'label', 'Label', 'label')", edition);
  run("INSERT INTO credits VALUES (?, 'label', 'producer', NULL,NULL,NULL)", edition);
  assert.equal(await submit({ archive, side: 'A', position: 1 }), 204);
  const nonce = 'b'.repeat(64);
  const delivery = { origin, nonce, archive, time: now, signature: sign('dottape-delivery-v1', origin, archive, now, nonce) };
  assert.equal(await submit(delivery, 'delivery'), 204);
  assert.equal(await submit(delivery, 'delivery'), 409);
  for (const [period,length] of Object.entries({ live:24, today:13, '7d':7, '30d':30, '12m':12, all:1 })) {
    const result = await live(request('live?period=' + period), DB, now);
    assert.equal(result.status, 200);
    const data = await result.json();
    assert.equal(data.series.length, length);
    assert.deepEqual(data.totals, { listens: 1, downloads: 1 });
    assert.deepEqual(data.players, [{ id: 'unstream-web', listens: 1 }]);
    assert.deepEqual(data.deliveries, [{ id: 'dottape', downloads: 1 }, { id: 'unstream', downloads: 0 }]);
    assert.deepEqual(data.unassigned, { listens: 0, downloads: 0 });
    assert.deepEqual(data.rows.map(row => [row.kind,row.listens,row.downloads,row.growth]), [
      ['edition',1,1,1], ['track',1,0,1], ['author',1,0,1], ['author',1,0,1],
    ]);
    assert.doesNotMatch(JSON.stringify(data), /nonce|signature|node"|archive"|profile"|label|visitor|@/);
    assert.equal(data.series.at(-1).downloads, 1);
  }
  const metrics = await (await weekly(request('metrics'), DB, now)).text();
  assert.match(metrics, /dottape_all_time_listens\{kind="author",id="mira"\} 1/);
  assert.match(metrics, /dottape_all_time_downloads\{kind="network",id="all"\} 1/);
  assert.equal(metrics.match(/# EOF/g).length, 1);
  run("UPDATE replicas SET analytics_from=NULL WHERE node='unstream'");
  assert.deepEqual((await snapshot(DB, 'all', now)).totals, { listens:0, downloads:1 });
  run("DELETE FROM replicas WHERE node='dottape'");
  assert.deepEqual((await snapshot(DB, 'all', now)).rows, []);
  for (const query of ['period=year','period=all&period=today','id=unknown']) {
    assert.equal((await live(request('live?' + query), DB, now)).status, 400);
  }
  assert.equal((await live(new Request(request('live'), { method:'POST' }), DB, now)).status, 405);
  assert.equal((await live(request('live'), undefined, now)).status, 503);
});

test('two approved players can share a grant without sharing counters or inflating network totals', async t => {
  const { DB, submit } = setup(t);
  const other = { origin: 'https://reader.example', id: 'independent-web', counter: 'independent-web' };
  const play = { archive, side:'A', position:1 };
  assert.equal(await submit(play, 'play', other.origin), 403);
  players.push(other);
  t.after(() => players.pop());
  assert.equal(await submit(play), 204);
  assert.equal(await submit(play, 'play', other.origin), 204);
  assert.equal(await submit(play, 'play', other.origin), 204);
  await prune(DB, now);
  for (const period of ['live', '7d', 'all']) {
    const data = await snapshot(DB, period, now);
    assert.deepEqual(data.players, [{ id:'unstream-web', listens:1 }, { id:other.id, listens:2 }]);
    assert.deepEqual(data.totals, { listens:3, downloads:0 });
    assert.ok(data.deliveries.every(d => d.downloads === 0));
    assert.equal(data.rows.find(r => r.kind === 'track').listens, 3);
  }
});

test('node totals count only deliveries, including historical cutover counts and eligible replicas', async t => {
  const { DB, run, submit } = setup(t);
  assert.equal(await submit({ archive, side: 'A', position: 1 }), 204);
  for (const grain of ['day', 'hour']) {
    const bucket = grain === 'day' ? '2026-12-15' : '2026-12-15T12';
    for (const { id } of nodes) {
      run("INSERT INTO live_counts VALUES (?,?,?,?,'',0,?)", grain, bucket, archive, id,
        grain === 'hour' ? 1 : id === 'unstream' ? 3 : 2);
    }
  }
  const data = await snapshot(DB, 'live', now);
  assert.deepEqual(data.deliveries, [{ id: 'dottape', downloads: 2 }, { id: 'unstream', downloads: 3 }]);
  assert.deepEqual(data.players, [{ id: 'unstream-web', listens: 1 }]);
  assert.equal(data.totals.downloads, 5);
  assert.equal(data.unassigned.downloads, 3);
  run("UPDATE replicas SET grant_until=? WHERE node='unstream'", now);
  assert.deepEqual((await snapshot(DB, 'live', now)).players, []);
  assert.deepEqual((await snapshot(DB, 'live', now)).deliveries, [{ id: 'dottape', downloads: 2 }]);
  run('DELETE FROM replicas');
  assert.deepEqual((await snapshot(DB, 'live', now)).deliveries, []);
});

test('legacy totals stay out of hourly bars and survive the UTC midnight boundary', async t => {
  const { DB, submit, run } = setup(t);
  run("INSERT INTO live_counts VALUES ('day','2026-12-15',?,'unstream','A',1,9)", archive);
  assert.equal(await submit({ archive, side: 'A', position: 1 }), 204);
  const next = Date.parse('2026-12-16T00:00Z');
  for (const date of [now, next]) {
    const result = await snapshot(DB, 'live', date);
    assert.equal(result.totals.listens, 10);
    assert.equal(result.unassigned.listens, 9);
    assert.equal(result.series.reduce((sum, point) => sum + point.listens, 0), 1);
  }
  assert.equal((await snapshot(DB, 'today', next)).totals.listens, 0);
  assert.equal((await snapshot(DB, 'live', now + 86400000)).totals.listens, 0);
  assert.equal((await snapshot(DB, '7d', next)).totals.listens, 10);
});

test('rolling comparison ignores older counts and retention keeps all-time monthly aggregates', async t => {
  const { DB, submit, run, db } = setup(t);
  run('UPDATE replicas SET analytics_from=?', now - week * 3);
  assert.equal(await submit({ archive, side: 'A', position: 1 }), 204);
  for (const [date,n] of [['2026-12-01',15],['2026-12-02',2],['2026-12-09',4]]) {
    run("INSERT INTO live_counts VALUES ('day',?,?,'unstream','A',1,?)",date, archive,n);
  }
  const data = await snapshot(DB, '7d', now);
  assert.equal(data.totals.listens, 5);
  assert.equal(data.rows[0].growth, 3);
  assert.equal((await snapshot(DB, '30d', now)).totals.listens, 22);
  run('UPDATE replicas SET grant_until=?', now + 61 * week);
  run('UPDATE services SET verified_until=?', now + 61 * week);
  await prune(DB, now + 60 * week);
  assert.deepEqual(db.prepare('SELECT DISTINCT grain FROM live_counts').all().map(row => row.grain), ['month']);
  run('UPDATE replicas SET analytics_from=NULL');
  await prune(DB, now + 60 * week);
  assert.equal(db.prepare('SELECT count(*) n FROM live_counts').get().n, 0);
});

test('a rollup failure rolls back the weekly increment atomically', async t => {
  const { db, submit } = setup(t);
  db.exec("CREATE TRIGGER reject_rollup BEFORE INSERT ON live_counts BEGIN SELECT RAISE(ABORT,'offline'); END");
  assert.equal(await submit({ archive, side: 'A', position: 1 }), 503);
  assert.equal(db.prepare('SELECT count(*) n FROM weekly_plays').get().n, 0);
});
