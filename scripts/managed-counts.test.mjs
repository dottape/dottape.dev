import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { communityDB } from './helpers/community-db.mjs';
import { collect, weekly, prune } from '../apps/docs/registry/counts.mjs';
import { refreshRegistry } from '../apps/docs/registry/monitor.mjs';
import { demos, nodes } from '../apps/docs/registry/pins.mjs';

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
  // Deterministic clock independent of the sqlite host.
  run('INSERT OR IGNORE INTO managed SELECT node,archive,revision,grant_until,grant_until,NULL FROM replicas');
  const env = { REGISTRY: DB, PLAY_LIMIT: { limit: async () => ({ success: true }) }, DOTTAPE_PROOF_KEY: key };
  const submit = (body, path = 'play', from = browser) => collect(new Request(request(path), {
    method: 'POST', headers: { Origin: from, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }), env, now).then(r => r.status);
  return { db, DB, env, run, submit };
}

test('plays require exact approved input and current authorization, aggregate immediately and suppress small weeks', async t => {
  const { db, DB, env, run, submit } = setup(t);
  const play = { archive, side: 'A', position: 1 };
  for (const extra of [{ archive: 'x' }, { side: 'C' }, { position: 2 }, { email: 'x' }, { info: 'z'.repeat(600) }]) {
    assert.equal(await submit({ ...play, ...extra }), 400);
  }
  assert.equal(await submit(play, 'play', 'https://other.example'), 403);
  for (let i = 0; i < 19; i++) assert.equal(await submit(play), 204);
  const get = async date => (await weekly(request('weekly'), DB, date)).json();
  assert.deepEqual((await get(now + week)).rows, []);
  for (let i = 0; i < 8; i++) assert.equal(await submit(play), 204);
  assert.deepEqual((await get(now)).rows, []);
  assert.equal(db.prepare('SELECT count(*) n FROM weekly_plays').get().n, 1);
  assert.deepEqual((await get(now + week)).rows.map(r => [r.kind,r.listens]), [['edition',20],['track',20]]);
  env.PLAY_LIMIT.limit = () => ({ success: false });
  assert.equal(await submit(play), 429);
  env.PLAY_LIMIT.limit = () => ({ success: true });
  run('UPDATE replicas SET analytics_from=NULL');
  assert.equal(await submit(play), 403);
  assert.deepEqual((await get(now + week)).rows, []);
  await prune(DB, now + week * 53);
  assert.equal(db.prepare('SELECT count(*) n FROM weekly_plays').get().n, 0);
});

test('delivery signatures bind the origin and archive, resist replay and expose only a separate rounded gauge', async t => {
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
  assert.deepEqual(result, { status: 'published', rows: [], downloads: [{ kind: 'edition', id: edition, week: '2026-12-14', downloads: 20 }] });
  assert.match(await (await weekly(request('metrics'), DB, now + week)).text(), /dottape_weekly_downloads\{.*\} 20/);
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
