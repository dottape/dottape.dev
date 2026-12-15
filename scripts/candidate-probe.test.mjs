import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { checkCandidate } from '../apps/docs/registry/candidate-probe.mjs';

const origin = 'https://candidate.example';
const token = 'ab'.repeat(32);
const hash = data => createHash('sha256').update(data).digest('hex');
const bytes = readFileSync(new URL('../apps/docs/public/node-check.tape', import.meta.url));
const demo = { archive: hash(bytes), bytes: bytes.length };
const input = { origin, challengeHash: hash(token), demo };
const terms = {
  revision: 2, payer: 'publisher', scope: 'selected-sales-node', replicaFeeToPublisher: 0,
  replicaSettlement: 'within-sales-node-fee', redownloadFee: 0, failoverFee: 0, retryFee: 0, model: 'free',
};
const node = {
  profile: 'dottape-public-replica-experimental', download: '/tapes/{sha256}.tape',
  ranges: 'bytes', privateDelivery: false, pricing: terms,
  telemetry: { health: '/healthz', ready: '/readyz', metrics: '/metrics', format: 'prometheus-0.0.4' },
};
const path = '/tapes/' + demo.archive + '.tape';
const range = `bytes ${bytes.length - 32}-${bytes.length - 1}/${bytes.length}`;
const tail = (data, value = range) => new Response(data, { status: 206, headers: { 'Content-Range': value } });
function fixture(overrides = {}) {
  const calls = [];
  const replies = [
    () => new Response(token), () => Response.json(node), () => Response.json({ ok: true }),
    () => Response.json({ ready: true }), () => new Response('dottape_node_live 1\ndottape_node_ready 1\n'),
    () => new Response(bytes), () => tail(bytes.subarray(-32)),
  ];
  const transport = async (url, init) => {
    const index = calls.push({ url, init }) - 1;
    return (overrides[index] ?? replies[index])();
  };
  return { calls, transport };
}

test('candidate checks are sequential, anonymous, confined to seven fixed requests and skip delivery counts', async () => {
  for (const pricing of [
    terms,
    { ...terms, model: 'fixed', currency: 'EUR', amountMinor: 125, unit: 'publication' },
    { ...terms, model: 'percentage', basisPoints: 500, basis: 'copy-sale-excluding-taxes-and-refunds' },
  ]) {
    const { calls, transport } = fixture({ 1: () => Response.json({ ...node, pricing }) });
    assert.deepEqual(await checkCandidate(input, transport), { ok: true, pricing });
    assert.deepEqual(calls.map(c => c.url), ['/.well-known/dottape-verification.txt',
      '/.well-known/dottape-node.json','/healthz','/readyz','/metrics',path,path].map(p => origin + p));
    for (const [index, { init }] of calls.entries()) {
      assert.equal(init.redirect, 'manual');
      assert.equal(init.credentials, 'omit');
      assert.equal(init.cache, 'no-store');
      assert.ok(init.signal instanceof AbortSignal);
      assert.deepEqual(init.headers, index < 5 ? {} : {
        'X-DotTape-Probe': '1', ...(index === 6 && { Range: 'bytes=' + (bytes.length - 32) + '-' }),
      });
    }
  }
});

test('fail at first invalid step and expose only a bounded reason', async () => {
  for (const [index, reason, reply] of [
    [0, 'proof', () => new Response('c'.repeat(64))],
    [0, 'proof', () => new Response(token + '\n')],
    [0, 'proof', () => Response.redirect('https://other.example/')],
    [0, 'proof', () => { throw Error('private body and address'); }],
    [1, 'profile', () => new Response('{')],
    [1, 'profile', () => new Response(' '.repeat(8193))],
    [1, 'profile', () => Response.json({ ...node, privateDelivery: true })],
    [1, 'profile', () => Response.json({ ...node, telemetry: { ...node.telemetry, ready: '/other' } })],
    [1, 'profile', () => Response.json({ ...node, download: 'https://other.example/' })],
    [2, 'health', () => Response.json({ ok: false })],
    [3, 'health', () => Response.json({ ready: false })],
    [4, 'health', () => new Response('dottape_node_live 1\ndottape_node_ready 1\ndottape_node_ready 0')],
    [5, 'demo', () => new Response(new Uint8Array(bytes.length))],
    [5, 'demo', () => new Response(bytes.subarray(1))],
    [5, 'demo', () => new Response(bytes, { headers: { 'Content-Length': bytes.length + 1 } })],
    [6, 'range', () => new Response(bytes.subarray(-32))],
    [6, 'range', () => tail(bytes.subarray(-32), 'bytes 0-31/32')],
    [6, 'range', () => tail(bytes.subarray(-31))],
    [6, 'range', () => tail(new Uint8Array(32))],
  ]) {
    const { calls, transport } = fixture({ [index]: reply });
    assert.deepEqual(await checkCandidate(input, transport), { ok: false, reason });
    assert.equal(calls.length, index + 1);
  }
  const uppercase = token.toUpperCase();
  const { transport } = fixture({ 0: () => new Response(uppercase) });
  assert.deepEqual(await checkCandidate({ ...input, challengeHash: hash(uppercase) }, transport), { ok:false, reason:'proof' });
});

test('pricing requires a known model, positive revision and exact public fields', async () => {
  for (const change of [{ revision: 0 }, { revision: 1.5 }, { scope: 'all' }, { retryFee: 1 },
    { unknown: 'secret' }, { model: 'subscription' }, { model: 'fixed', currency: 'EUR', amountMinor: -1, unit: 'publication' },
    { model: 'percentage', basisPoints: 10001, basis: 'copy-sale-excluding-taxes-and-refunds' }]) {
    const { transport, calls } = fixture({ 1: () => Response.json({ ...node, pricing: { ...terms, ...change } }) });
    assert.deepEqual(await checkCandidate(input, transport), { ok: false, reason: 'pricing' });
    assert.equal(calls.length, 2);
  }
});

test('private service binding uses only fixed public targets and its own demo', async () => {
  const { verify } = await import('../apps/docs/registry/verifier.mjs');
  const { candidateOrigin } = await import('../apps/docs/registry/candidate.mjs');
  const config = JSON.parse(readFileSync('apps/docs/registry/wrangler.verifier.jsonc','utf8'));
  assert.ok(config.compatibility_flags.includes('global_fetch_strictly_public'));
  assert.equal(config.workers_dev || config.preview_urls || !!config.routes || !!config.services,false);
  const target='https://node.music-lab.dev';
  const ask = origin => new Request('https://admission.internal/check',{method:'POST',
    body:JSON.stringify({origin,challengeHash:hash(token),demo:{archive:'arbitrary'}})});
  const {transport,calls}=fixture();
  for (const address of ['http://music-lab.dev','https://127.0.0.1','https://[::1]','https://0x7f000001',
    'https://node.local','https://localhost','https://node.internal','https://test.example.org',
    'https://u@music-lab.dev','https://music-lab.dev:8080','https://music-lab.dev/foo','https://dottape.dev']) {
    assert.equal(candidateOrigin(address),null);
    assert.equal((await verify(ask(address),transport)).status,400);
  }
  assert.equal(calls.length,0);
  assert.deepEqual(await (await verify(ask(target),transport)).json(),{ok:true,pricing:terms});
  assert.equal(calls.length,7);
  for (const {url,init} of calls) {
    assert.equal(new URL(url).origin,target);
    assert.equal(init.redirect,'manual');
    assert.equal(init.credentials,'omit');
    assert.equal(init.method,'GET');
    assert.ok(!new Headers(init.headers).has('Authorization'));
  }
});
