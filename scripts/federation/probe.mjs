import { createHash } from 'node:crypto';
import { get } from '../../apps/docs/registry/probes.mjs';
export { health } from '../../apps/docs/registry/probes.mjs';

// Network access is supplied by the operator. The local adapter never contacts the simulated origin.
export function localTransport(origin, port) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid local port.');
  return (url, options) => {
    const target = new URL(url);
    if (target.origin !== origin || target.search || target.hash) throw new Error('Unapproved test origin.');
    return fetch('http://127.0.0.1:' + port + target.pathname, options);
  };
}

export async function prove(transport, service) {
  const { origin, challenge, purpose } = service;
  const { data } = await get(transport, origin + '/.well-known/dottape-verification.txt', 200, 64);
  if (!Buffer.from(data).equals(Buffer.from(challenge))) throw new Error('Wrong challenge.');
  if (purpose === 'embed') return;
  const descriptor = await get(transport, origin + '/.well-known/dottape-node.json', 200, 8192);
  const node = JSON.parse(new TextDecoder().decode(descriptor.data));
  if (node.profile !== 'dottape-public-replica-experimental' || node.download !== '/tapes/{sha256}.tape' ||
      node.ranges !== 'bytes' || node.privateDelivery !== false ||
      node.telemetry?.health !== '/healthz' || node.telemetry.ready !== '/readyz' ||
      node.telemetry.metrics !== '/metrics' || node.telemetry.format !== 'prometheus-0.0.4') {
    throw new Error('Unsupported node.');
  }
}

export async function checkReplica(transport, { origin, archive, bytes }) {
  const url = origin + '/tapes/' + archive + '.tape';
  // Hash the full object in a single pass. Retain only the final range for comparison.
  const hash = createHash('sha256');
  let tail = Buffer.alloc(0);
  const full = await get(transport, url, 200, bytes, { 'X-DotTape-Probe': '1' }, chunk => {
    hash.update(chunk);
    tail = chunk.length >= 32 ? Buffer.from(chunk.subarray(-32)) : Buffer.concat([tail, chunk]).subarray(-32);
  });
  if (full.size !== bytes || hash.digest('hex') !== archive) {
    throw new Error('Archive mismatch.');
  }
  const start = bytes - 32;
  const partial = await get(transport, url, 206, 32, { Range: 'bytes=' + start + '-' });
  if (partial.headers.get('content-range') !== 'bytes ' + start + '-' + (bytes - 1) + '/' + bytes ||
      !Buffer.from(partial.data).equals(tail)) throw new Error('Invalid range.');
}
