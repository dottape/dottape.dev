import { candidateOrigin, demo } from './candidate.mjs';
import { checkCandidate } from './candidate-probe.mjs';

const paths = new Set(['/.well-known/dottape-verification.txt','/.well-known/dottape-node.json',
  '/healthz','/readyz','/metrics','/tapes/'+demo.archive+'.tape']);

// This Worker is only reachable by service binding. No database, credentials,
// private origin routing, public route or VPC. Cloudflare's public fetch policy
// is enforced on every connection, including after DNS changes.
export async function verify(request, transport) {
  if (request.method !== 'POST' || request.url !== 'https://admission.internal/check') return new Response(null,{status:404});
  const {origin,challengeHash} = await request.json();
  if (!origin || candidateOrigin(origin)!==origin || !/^[a-f0-9]{64}$/.test(challengeHash)) return new Response(null,{status:400});
  const result = await checkCandidate({origin,challengeHash,demo}, (url,init) => {
    const path = new URL(url).pathname;
    if (!paths.has(path) || url!==origin+path) throw new Error('Rejected destination');
    return transport(url,{method:'GET',headers:init.headers,cache:'no-store',signal:init.signal,
      credentials:'omit',redirect:'manual'});
  });
  return Response.json(result);
}

export default {
  fetch(request) { return verify(request,fetch); },
};
