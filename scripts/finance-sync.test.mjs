import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { communityDB } from './helpers/community-db.mjs';
import { summary, syncFinance } from '../apps/docs/finance/sync.mjs';
import { reportLines } from '../apps/docs/finance/display.mjs';
import { publicSource } from '../apps/docs/content.mjs';
import worker from '../apps/docs/worker.mjs';

const time = 1797285615;
const minute = time - time % 60;
const mint = { hash: 'private-tx', block: 42, wei: '950196244855', tokens: ['17', '18'], time };
const scan = async () => ({
  cursor: { block: 42, hash: 'private-block' }, through: time, mints: [mint],
});

function fixture(t) {
  const { DB } = communityDB(t);
  DB.exec(readFileSync('apps/docs/finance/schema.sql', 'utf8'));
  const env = {
    FINANCE_DB: DB, BASE_RPC_URL: 'https://rpc.example.test/', BASE_SPONSOR: 'private-payer',
    BASE_COLLECTION: 'private-contract', BASE_START_BLOCK: '42',
    CF_BILLING_ACCOUNT_ID: 'f'.repeat(32), CF_BILLING_TOKEN: 'private-token', CF_BILLING_ITEMS: 'private-row',
  };
  const remote = { rates: [[minute - 60, 0, 0, 0, 1], [minute, 0, 0, 0, 1325.08]], billing: 0 };
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.startsWith('https://api.exchange.coinbase.com/products/ETH-EUR/candles?')) return Response.json(remote.rates);
    if (!url.startsWith('https://api.cloudflare.com/') || remote.forbidden) return new Response(null, { status: 403 });
    remote.billing++;
    return Response.json({ success: true, result_info: { total_count: 1, count: 1, page: 1 }, result: [
      { id: 'private-row', receipt_id: 'private-receipt', status: 'paid', type: 'charge', amount_to_pay: 0, amount: 12.30, currency: 'USD' },
    ] });
  });
  return { env, remote, DB };
}

test('Finance · count copies per token and gas once per transaction, sum before rounding and isolate currencies', async t => {
  const { env, remote } = fixture(t);
  await syncFinance(env, scan);
  const { base, cloudflare } = await summary(env);
  assert.equal(base.copies, 2);
  assert.equal(base.wei, mint.wei);
  assert.equal(base.spentMicroEur, 1259);
  assert.equal(base.remainingMicroEur, null);
  assert.deepEqual(cloudflare.totals, [{ currency: 'USD', cents: 1230 }]);
  env.BASE_BUDGET_CENTS = '50000';
  await syncFinance(env, async (_, cursor) => {
    assert.equal(cursor.block, 42);
    return { cursor: { block: 43, hash: 'new' }, through: time + 1,
      mints: [{ ...mint, block: 43, hash: 'another', tokens: ['19'] }] };
  });
  const result = await summary(env);
  assert.equal(result.base.copies, 3);
  assert.equal(result.base.spentMicroEur, 2518);
  assert.equal(result.base.remainingMicroEur, 499997482);
  assert.equal(remote.billing, 1);
  assert.doesNotMatch(JSON.stringify(result), /private|example|receipt/);
  assert.equal((await summary({ ...env, BASE_SPONSOR: 'new' })).base, null);
  assert.equal((await summary({ ...env, CF_BILLING_ITEMS: 'new' })).cloudflare, null);
});

test('Finance · unavailable prices and duplicate tokens or transactions roll back the whole Base update', async t => {
  const { env, DB, remote } = fixture(t);
  remote.rates.pop();
  await assert.rejects(syncFinance(env, scan), /failed for base$/);
  assert.equal((await summary(env)).base, null);
  assert.ok((await summary(env)).cloudflare);
  remote.rates.push([minute, 1, 1, 1, 2000]);
  await syncFinance(env, scan);
  const before = await summary(env);
  for (const repeat of [{ hash: 'different' }, { tokens: ['99'] }]) {
    const next = async () => ({ cursor: { block: 44 }, through: time + 2, mints: [{ ...mint, ...repeat }] });
    await assert.rejects(syncFinance(env, next), /failed for base$/);
    assert.deepEqual(await summary(env), before);
    assert.equal(DB.prepare('SELECT count(*) FROM mint_receipts').first('count(*)'), 1);
  }
  DB.exec('UPDATE finance_reports SET updated = 1');
  remote.forbidden = true;
  await assert.rejects(syncFinance(env, async (_, cursor) => ({ cursor, through: time, mints: [] })), /failed for cloudflare$/);
  assert.equal((await summary(env)).cloudflare.stale, true);
  assert.deepEqual((await summary(env)).cloudflare.totals, before.cloudflare.totals);
});

test('Finance · two scans cannot commit the same revision even without mints', async t => {
  const { env } = fixture(t);
  delete env.CF_BILLING_TOKEN;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let waiting = 0;
  async function empty() {
    if (++waiting === 2) release();
    await gate;
    return { cursor: { block: 44 }, through: time, mints: [] };
  }
  const both = await Promise.allSettled([syncFinance(env, empty), syncFinance(env, empty)]);
  assert.deepEqual(both.map(x => x.status).sort(), ['fulfilled', 'rejected']);
});

test('Finance · Worker serves the same dated figures in four languages without triggering any upstream calls', async t => {
  const { env } = fixture(t);
  await syncFinance(env, scan);
  env.BASE_BUDGET_CENTS = '100';
  const get = (path, init) => worker.fetch(new Request('https://dottape.dev' + path, init), env);
  const data = await (await get('/api/finance/summary')).json();
  assert.equal(data.base.remainingMicroEur, 998741);
  assert.equal((await get('/api/finance/summary', { method: 'POST' })).status, 405);
  for (const lang of ['en', 'it', 'fr', 'es']) {
    const path = '/' + (lang === 'en' ? '' : lang + '/') + 'open-finance';
    env.ASSETS = { fetch(request) {
      assert.equal(request.headers.has('If-None-Match'), false);
      const markdown = new URL(request.url).pathname.endsWith('.md');
      const body = publicSource('open-finance', lang);
      return new Response(markdown ? body : '<p>' + body + '</p>', { headers: { ETag: 'old' } });
    } };
    for (const [url, accept] of [[path + '/', 'text/html'], [path + '/', 'text/markdown'], ['/markdown' + path + '.md', '*/*']]) {
      const response = await get(url, { headers: { Accept: accept, 'If-None-Match': 'old' } });
      assert.equal(response.headers.get('Cache-Control'), 'no-store');
      assert.equal(response.headers.has('etag'), false);
      const body = await response.text();
      for (const line of reportLines(lang, data)) assert.ok(body.includes(line));
      assert.doesNotMatch(body, /private-|finance-summary/);
    }
  }
});

test('Finance · without bindings no cron requests or fabricated balances', async () => {
  await worker.scheduled({}, {});
  assert.deepEqual(await summary({}), { base: null, cloudflare: null });
});
