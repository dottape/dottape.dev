import test from 'node:test';
import assert from 'node:assert/strict';
import { readBilling } from '../apps/docs/finance/cloudflare.mjs';

const env = {
  CF_BILLING_ACCOUNT_ID: 'a'.repeat(32),
  CF_BILLING_TOKEN: 'test-token',
  CF_BILLING_ITEMS: 'dedicated-account',
};
const charge = (id, fields = {}) => ({
  id, invoice_id: 'invoice-' + id, type: 'charge', action: 'subscription',
  status: 'paid', amount: 0.29, amount_to_pay: 0, currency: 'USD',
  description: 'private', hosted_invoice_url: 'https://private.invalid/', ...fields,
});
const page = (result, overrides = {}) => Response.json({
  success: true, result,
  result_info: { page: 1, total_count: result.length, count: result.length, per_page: 50, ...overrides },
});

test('Cloudflare · only selected charges, exact cents and no private fields', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, 'https://api.cloudflare.com/client/v4/accounts/' + env.CF_BILLING_ACCOUNT_ID +
      '/billing/history?per_page=50&page=1');
    assert.equal(init.method, 'GET');
    assert.equal(init.headers.Authorization, 'Bearer test-token');
    assert.equal(init.redirect, 'manual');
    assert.ok(init.signal instanceof AbortSignal);
    return page([
      charge('one-a'), charge('one-b', { amount: 12.34 }), charge('two', { currency: 'EUR' }),
      charge('other', { amount: 9999, description: 'dottape.dev' }),
    ]);
  });
  const result = await readBilling({ ...env, CF_BILLING_ITEMS: 'one-a, one-b,one-a,two' });
  assert.equal(fetch.mock.callCount(), 1);
  assert.deepEqual(result, {
    totals: [{ currency: 'EUR', cents: 29 }, { currency: 'USD', cents: 1263 }], pending: false,
  });
});

test('Cloudflare · dedicated account, adjustment on next page and ambiguous invoice', async t => {
  const first = Array.from({ length: 50 }, (_, i) => charge(String(i)));
  t.mock.method(globalThis, 'fetch', async url => url.endsWith('page=1')
    ? page(first, { total_count: 54 })
    : page([
      charge('a', { source_invoice_id: 'invoice-0', type: 'refund' }),
      charge('b', { invoice_id: 'invoice-1' }), charge('c', { currency: 'GBP' }),
      charge('d', { action: 'reversal' }),
    ], { page: 2, total_count: 54 }));
  assert.deepEqual(await readBilling(env), {
    totals: [{ currency: 'GBP', cents: 29 }, { currency: 'USD', cents: 48 * 29 }], pending: true,
  });
  assert.deepEqual(await readBilling({ ...env, CF_BILLING_ITEMS: '0,1,missing' }), { totals: [], pending: true });
});

test('Cloudflare · unsupported charges stay pending and unknown items never become zero', async t => {
  const invalid = [
    { type: 'payment' }, { status: 'unpaid' }, { amount_to_pay: 0.01 }, { amount_to_pay: null },
    { amount: 0 }, { amount: -1 }, { amount: 1.234 }, { amount: '1' }, { currency: 'JPY' },
    { invoice_id: null }, { action: 'refund' },
  ];
  t.mock.method(globalThis, 'fetch', async () => page(invalid.map((row, i) => charge(String(i), row))));
  assert.deepEqual(await readBilling(env), { totals: [], pending: true });
  assert.deepEqual(await readBilling({ ...env, CF_BILLING_ITEMS: 'missing' }), { totals: [], pending: true });
});

test('Cloudflare · only explicit, valid attribution can initiate a request', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => page([]));
  for (const fields of [
    { CF_BILLING_ACCOUNT_ID: '../bad' }, { CF_BILLING_TOKEN: '' }, { CF_BILLING_ITEMS: undefined },
    { CF_BILLING_ITEMS: '' }, { CF_BILLING_ITEMS: '*' }, { CF_BILLING_ITEMS: 'dedicated-account,id' },
  ]) await assert.rejects(readBilling({ ...env, ...fields }));
  assert.equal(fetch.mock.callCount(), 0);
});

test('Cloudflare · fail closed on HTTP errors, malformed or incomplete snapshots', async t => {
  const responses = [
    new Response('private', { status: 403 }), new Response(null, { status: 302 }),
    new Response('private'), Response.json({ success: false }), page([], { total_count: 501 }), page([], { total_count: 1 }),
    page([charge('a')], { count: 2 }), page([charge('a')], { page: 2 }),
    page([charge('a')], { total_count: 2 }), page([charge('a')], { total_count: 2, page: 2 }),
    page([charge('a')], { total_count: 2 }), page([charge('b')], { total_count: 3, page: 2 }),
  ];
  t.mock.method(globalThis, 'fetch', async () => responses.shift());
  for (let i = 0; i < 10; i++) await assert.rejects(readBilling(env), /^Error: Invalid or incomplete Cloudflare billing data$/);
  assert.equal(responses.length, 0);
});
