import { allTimeMetrics, snapshot } from './live.mjs';
import { openAnalytics, analyticsResponse } from '../analytics.mjs';
import { demos, nodes, players, playGrant } from '../../docs/registry/pins.mjs';
import { authentic, proofKey } from './managed.mjs';

const day = 86400000;
function monday(now, offset = 0) {
  return new Date(now - ((new Date(now).getUTCDay() + 6) % 7 + offset * 7) * day).toISOString().slice(0, 10);
}

async function read(request) {
  if (!/^application\/json(?:;\s*charset=utf-8)?$/i.test(request.headers.get('content-type')) ||
      !request.body || Number(request.headers.get('content-length')) > 512) return null;
  let length = 0;
  const bytes = new Uint8Array(512);
  for await (const chunk of request.body) {
    if (chunk.length + length > 512) return null;
    bytes.set(chunk, length);
    length += chunk.length;
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length)));
}

const active = `SELECT 1 FROM replicas r JOIN services s ON s.id=r.node JOIN archives a ON a.sha256=r.archive
  WHERE r.node=? AND s.origin=? AND s.purpose='node' AND r.archive=? AND a.edition=? AND a.bytes=?
    AND r.grant_until>? AND s.verified_until>? AND r.analytics_from<=? AND s.health='ready'
    AND s.sampled_at>? AND s.sampled_at<=? AND r.checked_at>? AND r.checked_at<=?`;

// Re-evaluate the exact same grant inside the same D1 transaction. No separate
// event table, listener identifier, or dependency on connection-local changes().
function rollups(db, now, archive, node, side, position, eligibility, params) {
  const iso = new Date(now).toISOString();
  return db.prepare(`WITH slots(grain,bucket) AS (VALUES ('hour',?),('day',?),('month',?))
    INSERT INTO live_counts SELECT grain,bucket,?,?,?,?,1 FROM slots WHERE ${eligibility}
    ON CONFLICT(grain,bucket,archive,node,side,position) DO UPDATE SET amount=amount+1`)
    .bind(iso.slice(0,13), iso.slice(0,10), iso.slice(0,7), archive, node, side, position, ...params);
}

export async function collect(request, env, now = Date.now()) {
  const url = new URL(request.url);
  const play = url.pathname === '/api/analytics/play';
  const headers = new Headers({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
  const reply = status => new Response(null, { status, headers });
  if (url.search || request.headers.has('cookie') || request.headers.has('authorization')) return reply(400);
  const player = play && players.find(p => p.origin === request.headers.get('origin'));
  if (play) {
    if (!player || request.headers.get('Sec-GPC') === '1' || request.headers.get('DNT') === '1') return reply(403);
    headers.set('Access-Control-Allow-Origin', player.origin);
    headers.set('Vary', 'Origin');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');
    headers.set('Access-Control-Allow-Methods', 'POST');
    if (request.method === 'OPTIONS') return reply(204);
  }
  if (request.method !== 'POST') return reply(405);
  const db = env.REGISTRY;
  if (!db) return reply(503);
  const data = await read(request).catch(() => null);
  const pin = demos.find(d => d.archive === data?.archive);
  if (!pin || Object.keys(data).length !== (play ? 3 : 5)) return reply(400);
  const node = nodes.find(n => play ? n.id === playGrant : n.origin === data.origin);
  if (!node) return reply(403);
  const { archive, side, position, time, nonce, signature } = data;
  const params = [node.id, node.origin, archive, pin.edition, pin.bytes, now, now, now,
    now - 900000, now, now - 7200000, now];
  const week = monday(now);
  try {
    if (play) {
      if (!['A','B'].includes(side) || !Number.isSafeInteger(position) || position < 1 ||
          position > (pin.segmentsPerTrack ? 9 : 1)) return reply(400);
      // A shared ceiling per public track, with no listener/IP key.
      const limited = await env.PLAY_LIMIT.limit({ key: archive + '/' + side + position });
      if (!limited.success) return reply(429);
      const eligibility = `EXISTS(${active}) AND EXISTS(SELECT 1 FROM tracks WHERE edition=? AND side=? AND position=?)`;
      const criteria = [...params, pin.edition, side, (position - 1) * (pin.segmentsPerTrack ?? 1) + 1];
      const [result] = await db.batch([
        db.prepare(`INSERT INTO weekly_plays SELECT ?,?,?,?,1 WHERE ${eligibility}
          ON CONFLICT(week,archive,side,position) DO UPDATE SET listens=listens+1`)
          .bind(week, archive, side, position, ...criteria),
        rollups(db, now, archive, player.counter, side, position, eligibility, criteria),
      ]);
      return reply(result.meta.changes ? 204 : 403);
    }
    if (!Number.isSafeInteger(time) || Math.abs(time - now) > 60000 ||
        typeof nonce !== 'string' || !/^[0-9a-f]{64}$/.test(nonce) ||
        !await authentic(proofKey(env, node.id), ['dottape-delivery-v1', node.origin, archive, time, nonce].join('\n'), signature)) {
      return reply(403);
    }
    // A replay aborts the transaction before it can touch a weekly total.
    const [, result] = await db.batch([
      db.prepare('INSERT INTO delivery_nonces VALUES (?,?)').bind(nonce, now + 120000),
      db.prepare(`INSERT INTO weekly_downloads SELECT ?,?,?,1 WHERE EXISTS(${active})
        ON CONFLICT(week,archive,node) DO UPDATE SET downloads=downloads+1`).bind(week, archive, node.id, ...params),
      rollups(db, now, archive, node.id, '', 0, `EXISTS(${active})`, params),
    ]);
    return reply(result.meta.changes ? 204 : 403);
  } catch (error) {
    return reply(String(error).includes('UNIQUE constraint failed: delivery_nonces.nonce') ? 409 : 503);
  }
}

export async function prune(db, now = Date.now()) {
  if (!db) return;
  const date = new Date(now);
  const firstMonth = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - 12, 1));
  await db.batch([
    db.prepare("DELETE FROM live_counts WHERE grain='hour' AND bucket<?")
      .bind(new Date(now - 32 * day).toISOString().slice(0, 13)),
    db.prepare("DELETE FROM live_counts WHERE grain='day' AND bucket<?").bind(firstMonth.toISOString().slice(0, 10)),
    db.prepare(`DELETE FROM live_counts WHERE grain='month' AND NOT EXISTS (
      SELECT 1 FROM replicas r JOIN services s ON r.node=s.id WHERE r.node=CASE
        WHEN live_counts.side='' THEN live_counts.node ELSE ? END
        AND r.archive=live_counts.archive AND r.analytics_from IS NOT NULL AND r.grant_until>? AND s.verified_until>?)`).bind(playGrant, now, now),
    db.prepare('DELETE FROM delivery_nonces WHERE expires<?').bind(now),
    db.prepare('DELETE FROM weekly_plays WHERE week<?').bind(monday(now, 52)),
    db.prepare('DELETE FROM weekly_downloads WHERE week<?').bind(monday(now, 52)),
  ]);
}

export async function weekly(request, db, now = Date.now()) {
  if (!['GET','HEAD'].includes(request.method)) return analyticsResponse(request, undefined, now);
  try {
    const bounds = [monday(now, 52), monday(now)];
    const [plays, transfers, grants, credits] = (await db.batch([
      db.prepare('SELECT * FROM weekly_plays WHERE week>=? AND week<?').bind(...bounds),
      db.prepare('SELECT * FROM weekly_downloads WHERE week>=? AND week<?').bind(...bounds),
      db.prepare(`SELECT r.node,r.archive,r.analytics_from,s.origin,a.edition FROM replicas r
        JOIN services s ON s.id=r.node JOIN archives a ON a.sha256=r.archive
        WHERE s.purpose='node' AND s.verified_until>? AND r.grant_until>? AND r.analytics_from<=?
        AND r.checked_at IS NOT NULL`).bind(now, now, now),
      db.prepare(`SELECT DISTINCT c.edition,c.side,c.position,p.profile FROM credits c
        JOIN parties p ON c.edition=p.edition AND p.local_id=c.party
        WHERE c.side IS NOT NULL AND p.profile IS NOT NULL`),
    ])).map(item => item.results);
    const approved = (archive, node, week) => grants.find(g => g.archive === archive && g.node === node &&
      nodes.some(n => n.id === node && n.origin === g.origin) && demos.some(d => d.archive === archive && d.edition === g.edition) &&
      g.analytics_from < Date.parse(week + 'T00:00:00Z') + 7 * day);
    const reports = [];
    for (const { week, archive, side, position, listens } of plays) {
      const grant = approved(archive, playGrant, week);
      if (grant) reports.push({ node: playGrant, edition: grant.edition, week, side, position, listens, revision: 1 });
    }
    const rows = openAnalytics(reports, (_, edition, side, position) => {
      const size = demos.find(d => d.edition === edition).segmentsPerTrack ?? 1;
      const authors = credits.filter(c => c.edition === edition && c.side === side &&
        Math.ceil(c.position / size) === position).map(c => c.profile);
      return { authors };
    }, now);
    const combined = new Map();
    for (const { week, archive, node, downloads } of transfers) {
      const grant = approved(archive, node, week);
      if (!grant) continue;
      const key = week + '/' + grant.edition;
      const row = combined.get(key) ?? { kind: 'edition', id: grant.edition, week, downloads: 0 };
      row.downloads += downloads;
      combined.set(key, row);
    }
    const downloads = [...combined.values()].filter(row => row.downloads > 0);
    const weeklyResponse = analyticsResponse(request, { rows, downloads, expiresAt: now + 60000 }, now);
    if (!weeklyResponse.ok || request.method === 'HEAD' || !new URL(request.url).pathname.endsWith('/metrics')) return weeklyResponse;
    const allTime = allTimeMetrics(await snapshot(db, 'all', now));
    return new Response(allTime + await weeklyResponse.text(), { headers: weeklyResponse.headers });
  } catch { return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } }); }
}
