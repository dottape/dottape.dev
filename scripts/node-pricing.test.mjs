import test from 'node:test';
import assert from 'node:assert/strict';

// RFC 0002 examples only. Amounts in cents. The example rounds the fee once,
// rounds replica shares down and leaves any residual cent with the sales node.
function allocation(net, { rate, shares }) {
  if (![net, rate, ...shares].every(n => Number.isSafeInteger(n) && n >= 0) ||
      rate > 10000 || shares.reduce((a, b) => a + b, 0) > 10000) throw new Error('Invalid agreement');
  const fee = Number((BigInt(net) * BigInt(rate) + 5000n) / 10000n);
  const replicas = shares.map(weight => Number(BigInt(fee) * BigInt(weight) / 10000n));
  return [net - fee, fee - replicas.reduce((a, b) => a + b, 0), ...replicas];
}

// Model a single authoritative sales ledger. Replica reports carry the original
// sale ID. Refund events are incremental, with their own stable identifiers.
function ledger() {
  const sales = new Map();
  return function record({ sale, refund, cents, agreement }) {
    const prior = sales.get(sale);
    if (!refund) {
      if (prior) {
        if (prior.gross !== cents) throw new Error('Conflicting sale');
        return [];
      }
      const split = allocation(cents, agreement);
      sales.set(sale, { gross: cents, net: cents, agreement: structuredClone(agreement), refunds: new Map() });
      return split;
    }
    if (!prior || !Number.isSafeInteger(cents) || cents <= 0) throw new Error('Invalid refund');
    if (prior.refunds.has(refund)) {
      if (prior.refunds.get(refund) !== cents) throw new Error('Conflicting refund');
      return [];
    }
    if (cents > prior.net) throw new Error('Excess refund');
    const before = allocation(prior.net, prior.agreement);
    prior.net -= cents;
    prior.refunds.set(refund, cents);
    return allocation(prior.net, prior.agreement).map((amount, i) => amount - before[i]);
  };
}

test('One publisher fee regardless of the replica selected by the listener', () => {
  const record = ledger();
  const sale = { sale: 'sale-1', cents: 1000, agreement: { rate: 500, shares: [2000, 2000] } };
  assert.deepEqual(record(sale), [950, 30, 10, 10]);
  assert.deepEqual(record({ ...sale, source: 'other-replica', advertisedRate: 800 }), []);
  assert.throws(() => record({ ...sale, cents: 1100 }), /Conflicting sale/);
  sale.agreement.rate = 800;
  const refund = { sale: 'sale-1', refund: 'refund-1', cents: 400 };
  assert.deepEqual(record(refund), [-380, -12, -4, -4]);
  assert.deepEqual(record(refund), []);
  assert.throws(() => record({ ...refund, cents: 401 }), /Conflicting refund/);
  assert.throws(() => record({ ...refund, refund: 'extra', cents: 601 }), /Excess refund/);
  assert.deepEqual(record({ ...refund, refund: 'refund-2', cents: 600 }), [-570, -18, -6, -6]);
});

test('Free sales, rounding and replica shares never create a second publisher fee', () => {
  assert.deepEqual(allocation(1000, { rate: 0, shares: [5000, 5000] }), [1000, 0, 0, 0]);
  assert.throws(() => allocation(1000, { rate: 500, shares: [6000, 5000] }), /Invalid agreement/);
  for (const net of [0, 1, 10, 99, 123, 12345]) {
    const [publisher] = allocation(net, { rate: 500, shares: [] });
    const amounts = allocation(net, { rate: 500, shares: [3000, 3000, 4000] });
    assert.equal(amounts[0], publisher);
    assert.ok(amounts.every(amount => amount >= 0));
    assert.equal(amounts.reduce((sum, amount) => sum + amount), net);
  }
});
