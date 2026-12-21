import { demos, nodes } from '../../docs/registry/pins.mjs';

const minute = 60000;
const digest = /^[0-9a-f]{64}$/;
const filters = new Map([
  ['edition', digest], ['archive', digest], ['node', /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/],
  ['recording', /^[A-Za-z0-9_-]{1,64}$/], ['author', /^[^\u0000-\u001f\u007f]{1,256}$/u],
]);
const fresh = (at, now, maxAge) => Number.isSafeInteger(at) && at <= now && now - at < maxAge;
const placeholders = values => values.map(() => '?').join(',');

function nodeView(pin, services, now) {
  const service = services.find(row => row.id === pin.id && row.origin === pin.origin);
  const verified = service?.verified_until > now;
  const sampledAt = verified && Number.isSafeInteger(service.sampled_at) && service.sampled_at <= now
    ? service.sampled_at : null;
  let status = 'unverified';
  if (verified) status = fresh(sampledAt, now, 15 * minute) && service.health ? service.health : 'stale';
  return { id: pin.id, origin: pin.origin, status, sampledAt,
    authorizedUntil: verified ? new Date(service.verified_until).toISOString() : null,
    renewedAt: verified && service.renewed_at ? new Date(service.renewed_at).toISOString() : null };
}

async function snapshot(db, filter, now) {
  const nodeIds = nodes.map(node => node.id);
  const archives = demos.map(demo => demo.archive);
  const digests = demos.map(demo => demo.edition);
  // One read snapshot prevents mixing a revoked grant with a newer health check.
  // Read only pinned records. Keep track lists out of the default summary.
  const statements = [
    db.prepare(`SELECT id,origin,verified_until,sampled_at,health,
      (SELECT max(renewed_at) FROM managed WHERE node=services.id AND expected_proof=services.verified_until) AS renewed_at FROM services
      WHERE purpose='node' AND id IN (${placeholders(nodeIds)})`).bind(...nodeIds),
    db.prepare(`SELECT r.node,r.archive,r.checked_at,a.edition,a.bytes,e.title,
        (SELECT COUNT(*) FROM tracks WHERE edition=e.digest) AS trackCount
      FROM replicas r JOIN archives a ON a.sha256=r.archive JOIN editions e ON e.digest=a.edition
      WHERE a.codec='wav' AND e.version='0.1' AND a.representation IS NULL
        AND r.node IN (${placeholders(nodeIds)}) AND r.archive IN (${placeholders(archives)})
        AND r.grant_until>? AND r.checked_at>? AND r.checked_at<=?
        AND (? IS NULL OR EXISTS (SELECT 1 FROM tracks WHERE edition=e.digest AND recording=?))
      ORDER BY r.node`).bind(...nodeIds, ...archives, now, now - 120 * minute, now,
        filter.recording ?? null, filter.recording ?? null),
    db.prepare(`SELECT c.edition,c.party,c.role,c.work,c.side,c.position,p.display_name AS name,p.profile,
        t.recording FROM credits c JOIN parties p ON p.edition=c.edition AND p.local_id=c.party
      LEFT JOIN tracks t ON t.edition=c.edition AND t.side=c.side AND t.position=c.position
      WHERE c.edition IN (${placeholders(digests)}) ORDER BY c.party,c.role`).bind(...digests),
  ];
  if (filter.edition && digests.includes(filter.edition)) {
    statements.push(db.prepare(`SELECT side,position,recording,title FROM tracks
      WHERE edition=? ORDER BY side,position`).bind(filter.edition));
  }
  const [services, replicas, credits, tracks] = (await db.batch(statements)).map(result => {
    if (!result.success || !Array.isArray(result.results)) throw new Error('Unavailable snapshot.');
    return result.results;
  });
  const directory = nodes.filter(pin => !filter.node || filter.node === pin.id)
    .map(pin => nodeView(pin, services, now));
  const editions = [];
  for (const demo of demos) {
    if (filter.edition && filter.edition !== demo.edition || filter.archive && filter.archive !== demo.archive) continue;
    const matches = replicas.filter(r => r.edition === demo.edition && r.archive === demo.archive &&
      r.bytes === demo.bytes && r.title === demo.title && r.trackCount > 0);
    const locations = [];
    for (const { id, origin, status } of directory) {
      const match = matches.find(r => r.node === id);
      if (status !== 'ready' || !match) continue;
      locations.push({ node: id, archive: demo.archive, bytes: demo.bytes, codec: 'wav',
        url: origin + '/tapes/' + demo.archive + '.tape', checkedAt: match.checked_at });
    }
    if (!locations.length) continue;
    const attribution = credits.filter(c => c.edition === demo.edition);
    if (filter.author && !attribution.some(c => (c.party === filter.author || c.profile === filter.author) &&
        (!filter.recording || c.recording === filter.recording))) continue;
    const creditList = (side, position) => attribution.filter(c => c.side === side && c.position === position)
      .map(({ party, role, work, name, profile }) => ({ party, role, work, name, profile }));
    const occurrenceCount = matches[0].trackCount;
    const size = demo.segmentsPerTrack ?? 1;
    if (occurrenceCount % size !== 0) continue;
    const item = { digest: demo.edition, title: demo.title, version: '0.1', profile: demo.profile,
      trackCount: occurrenceCount / size, occurrenceCount, editionCredits: creditList(null, null), replicas: locations };
    if (tracks) {
      const entries = tracks.map(t => ({ ...t, credits: creditList(t.side, t.position) }));
      item.tracks = [];
      for (let i = 0; i < entries.length; i += size) {
        const first = entries[i];
        if (size === 1) item.tracks.push(first);
        else {
          const segments = entries.slice(i, i + size);
          if (segments.some(s => s.side !== first.side || s.title !== first.title)) throw new Error('Invalid score.');
          item.tracks.push({ side: first.side, position: 1 + (first.position - 1) / size, title: first.title, segments });
        }
      }
    }
    editions.push(item);
  }
  return { nodes: directory, editions };
}

export async function catalog(request, db, now = Date.now()) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow',
    'Access-Control-Allow-Origin': '*',
  });
  const reply = (status, data) => new Response(request.method === 'HEAD' ? null : JSON.stringify(data), { status, headers });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    headers.set('Allow', 'GET, HEAD');
    return reply(405, { error: 'Method not allowed.' });
  }
  const filter = {};
  for (const [key, value] of new URL(request.url).searchParams) {
    if (!filters.get(key)?.test(value) || !value.trim() || Object.hasOwn(filter, key)) {
      return reply(400, { error: 'Invalid catalog filter.' });
    }
    filter[key] = value;
  }
  try {
    return reply(200, await snapshot(db, filter, now));
  } catch {
    return reply(503, { error: 'Catalog unavailable.' });
  }
}
