import { get, health } from './probes.mjs';

const hex = /^[a-f0-9]{64}$/;
const positive = n => Number.isSafeInteger(n) && n > 0;
const profile = {
  profile: 'dottape-public-replica-experimental', download: '/tapes/{sha256}.tape',
  ranges: 'bytes', privateDelivery: false,
};
const telemetry = {
  health: '/healthz', ready: '/readyz', metrics: '/metrics', format: 'prometheus-0.0.4',
};
function matches(input, expected) {
  return input && Object.keys(input).length === Object.keys(expected).length &&
    Object.entries(expected).every(([key, value]) => input[key] === value);
}

function pricing(input) {
  if (!positive(input?.revision)) return null;
  const terms = {
    revision: input.revision, payer: 'publisher', scope: 'selected-sales-node',
    replicaFeeToPublisher: 0, replicaSettlement: 'within-sales-node-fee',
    redownloadFee: 0, failoverFee: 0, retryFee: 0, model: input.model,
  };
  if (input.model === 'fixed') {
    if (typeof input.currency !== 'string' || !/^[A-Z]{3}$/.test(input.currency) || !positive(input.amountMinor)) return null;
    Object.assign(terms, { currency: input.currency, amountMinor: input.amountMinor, unit: 'publication' });
  } else if (input.model === 'percentage') {
    if (!positive(input.basisPoints) || input.basisPoints > 10000) return null;
    Object.assign(terms, { basisPoints: input.basisPoints, basis: 'copy-sale-excluding-taxes-and-refunds' });
  } else if (input.model !== 'free') return null;
  return matches(input, terms) ? terms : null;
}

async function digest(bytes) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('');
}

// The isolated transport enforces destination policy. No URL from a response is followed.
// The demo's reference length and digest come from the registry, never the candidate.
export async function checkCandidate({ origin, challengeHash, demo }, transport) {
  let reason = 'proof';
  try {
    const deadline = AbortSignal.timeout(20000);
    const send = (url, init) => transport(url, { ...init, signal: AbortSignal.any([deadline, init.signal]) });
    const text = new TextDecoder('utf-8', { fatal: true });
    const proof = await get(send, origin + '/.well-known/dottape-verification.txt', 200, 64);
    if (proof.size !== 64 || !hex.test(text.decode(proof.data)) || await digest(proof.data) !== challengeHash) {
      return { ok: false, reason };
    }
    reason = 'profile';
    const descriptor = await get(send, origin + '/.well-known/dottape-node.json', 200, 8192);
    const { pricing: proposal, telemetry: paths, ...capabilities } = JSON.parse(text.decode(descriptor.data));
    if (!matches(capabilities, profile) || !matches(paths, telemetry)) return { ok: false, reason };
    reason = 'pricing';
    const terms = pricing(proposal);
    if (!terms) return { ok: false, reason };
    reason = 'health';
    if (await health(send, origin) !== 'ready') return { ok: false, reason };

    reason = 'demo';
    const { archive, bytes } = demo;
    if (typeof archive !== 'string' || !hex.test(archive) || !positive(bytes) || bytes < 32 || bytes > 4 * 1024 * 1024) {
      return { ok: false, reason };
    }
    const url = origin + '/tapes/' + archive + '.tape';
    const headers = { 'X-DotTape-Probe': '1' };
    const full = await get(send, url, 200, bytes, headers);
    if (full.size !== bytes || await digest(full.data) !== archive) return { ok: false, reason };

    reason = 'range';
    const start = bytes - 32;
    const tail = await get(send, url, 206, 32, { ...headers, Range: 'bytes=' + start + '-' });
    if (tail.size !== 32 || tail.headers.get('content-range') !== `bytes ${start}-${bytes - 1}/${bytes}` ||
        !tail.data.every((byte, i) => byte === full.data[start + i])) return { ok: false, reason };
    return { ok: true, pricing: terms };
  } catch {
    return { ok: false, reason };
  }
}
