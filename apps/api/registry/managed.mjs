import { get } from '../../docs/registry/probes.mjs';

const utf8 = new TextEncoder();
const digest = /^[a-f0-9]{64}$/;
export function proofKey(env, id) {
  return id === 'dottape' ? env.DOTTAPE_PROOF_KEY : id === 'unstream' ? env.UNSTREAM_PROOF_KEY : undefined;
}

export async function authentic(secret, message, signature) {
  if (!digest.test(secret) || typeof signature !== 'string' || !digest.test(signature)) return false;
  const key = await crypto.subtle.importKey('raw', utf8.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const bytes = Uint8Array.from(signature.match(/../g), pair => parseInt(pair, 16));
  return crypto.subtle.verify('HMAC', key, bytes, utf8.encode(message));
}

export async function prove(transport, origin, secret) {
  const challenge = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
  try {
    const { data } = await get(transport, origin + '/.well-known/dottape-verification.txt?challenge=' + challenge, 200, 64);
    return authentic(secret, ['dottape-node-proof-v1', origin, challenge].join('\n'), new TextDecoder().decode(data));
  } catch { return false; }
}

// The health sample and all full hashes must still match in this transaction.
// Changing either deadline, revision, or policy breaks automatic renewal.
export function renewal(db, service, grants, now) {
  const { id, origin, verified_until } = service;
  const until = now + 30 * 86400000;
  const writes = [db.prepare(`UPDATE services SET verified_until=?
    WHERE id=? AND origin=? AND purpose='node' AND verified_until=? AND sampled_at=? AND health='ready'
    AND (SELECT count(*) FROM managed m JOIN replicas r USING(node,archive)
      WHERE m.node=? AND m.expected_proof=? AND m.revision=r.revision
      AND m.expected_grant=r.grant_until AND r.grant_until>? AND r.checked_at=?)=?`)
    .bind(until, id, origin, verified_until, now, id, verified_until, now, now, grants.length)];
  for (const grant of grants) {
    writes.push(db.prepare(`UPDATE replicas SET grant_until=? WHERE node=? AND archive=? AND revision=?
      AND grant_until=? AND checked_at=? AND EXISTS(SELECT 1 FROM services WHERE id=? AND verified_until=? AND sampled_at=?)`)
      .bind(until, id, grant.archive, grant.revision, grant.grant_until, now, id, until, now));
  }
  writes.push(db.prepare(`UPDATE managed SET expected_grant=?,expected_proof=?,renewed_at=?
    WHERE node=? AND expected_proof=? AND EXISTS(SELECT 1 FROM replicas r WHERE r.node=managed.node
      AND r.archive=managed.archive AND r.revision=managed.revision AND r.grant_until=? AND r.checked_at=?)`)
    .bind(until, until, now, id, verified_until, until, now));
  return writes;
}
