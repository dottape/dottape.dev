import { proofKey, prove, renewal } from './managed.mjs';
import { demos, nodes } from '../../docs/registry/pins.mjs';
import { get, health } from '../../docs/registry/probes.mjs';

const hour = 3600000;
const hex = data => Array.from(new Uint8Array(data), n => n.toString(16).padStart(2, '0')).join('');

async function inspect(transport, origin, demo, checkedAt, now) {
  // Always derive the request from deployment pins, never from a catalog URL.
  const { bytes, archive } = demo;
  const url = origin + '/tapes/' + archive + '.tape';
  try {
    const range = await get(transport, url, 206, 32, { Range: 'bytes=' + (bytes - 32) + '-' });
    if (range.size !== 32 || range.headers.get('etag') !== '"' + archive + '"' ||
        range.headers.get('content-range') !== 'bytes ' + (bytes - 32) + '-' + (bytes - 1) + '/' + bytes) return null;
    if (checkedAt && checkedAt <= now && now - checkedAt < hour) return checkedAt;
    const full = await get(transport, url, 200, bytes, { 'X-DotTape-Probe': '1' });
    if (full.size !== bytes || !range.data.every((byte, i) => byte === full.data[bytes - 32 + i]) ||
        hex(await crypto.subtle.digest('SHA-256', full.data)) !== archive) return null;
    return now;
  } catch { return null; }
}

export async function refreshRegistry(db, transport = fetch, now = Date.now(), env = {}) {
  if (!db) return;
  const { results } = await db.prepare(`SELECT s.id,s.origin,s.verified_until,s.sampled_at,r.archive,r.revision,r.checked_at,r.grant_until,
      m.renewed_at,m.expected_grant,m.expected_proof,m.revision AS renewable_revision
    FROM services s LEFT JOIN replicas r ON s.id=r.node AND r.grant_until>?
    LEFT JOIN managed m ON m.node=s.id AND m.archive=r.archive
    WHERE purpose='node' AND verified_until>? AND id IN (?,?)`).bind(now, now, ...nodes.map(n => n.id)).all();
  return Promise.all(nodes.map(async ({ id, origin }) => {
    const records = results.filter(r => r.id === id && r.origin === origin);
    if (!records.length) return;
    const service = records[0];
    const began = Date.now();
    const state = await health(transport, origin);
    const latency = Date.now() - began;
    const verified = [];
    let failures = 0;
    const writes = [db.prepare(`UPDATE services SET health=?,sampled_at=?
      WHERE id=? AND origin=? AND verified_until=? AND sampled_at IS ?`)
      .bind(state, now, id, origin, service.verified_until, service.sampled_at)];
    if (state === 'ready') {
      const key = proofKey(env, id);
      const managed = records.filter(r => demos.some(d => d.archive === r.archive) &&
        r.verified_until === r.expected_proof && r.grant_until === r.expected_grant && r.revision === r.renewable_revision);
      const due = managed.some(r => !r.renewed_at || Math.min(r.grant_until, r.verified_until) <= now + 168 * hour);
      let renew = key && due && await prove(transport, origin, key);
      for (const demo of demos) {
        const grant = records.find(r => r.archive === demo.archive);
        if (!grant) continue;
        const checked = await inspect(transport, origin, demo, renew ? null : grant.checked_at, now);
        if (checked) verified.push({ archive: grant.archive, checked });
        else failures++;
        if (managed.includes(grant) && checked !== now) renew = false;
        if (checked !== grant.checked_at) {
          writes.push(db.prepare(`UPDATE replicas SET checked_at=? WHERE node=? AND archive=?
            AND revision=? AND checked_at IS ? AND grant_until>?
            AND EXISTS (SELECT 1 FROM services WHERE id=? AND sampled_at=?)`)
            .bind(checked, id, grant.archive, grant.revision, grant.checked_at, now, id, now));
        }
      }
      if (renew) writes.push(...renewal(db, service, managed, now));
    }
    const [update] = await db.batch(writes);
    if (update.meta.changes) return { id, state, latency, failures, verified };
  }));
}
