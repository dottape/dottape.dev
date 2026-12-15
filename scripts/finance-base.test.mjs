import test from 'node:test';
import assert from 'node:assert/strict';
import { scanBase } from '../apps/docs/finance/base.mjs';

const env = {
  BASE_RPC_URL: 'https://rpc.example.test/', BASE_START_BLOCK: '100',
  BASE_COLLECTION: '0x' + 'a'.repeat(40), BASE_SPONSOR: '0x' + 'b'.repeat(40),
};
const transfer = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const hex = n => '0x' + n.toString(16);
const word = n => '0x' + n.toString(16).padStart(64, '0');
const timestamp = 1764691201;
const header = n => ({ hash: word(n), number: hex(n), timestamp: hex(timestamp + n) });
const checkpoint = block => ({ block, hash: word(block) });

function mint(n, i = 0, tokens = [n]) {
  const shared = {
    blockNumber: hex(n), blockHash: word(n), transactionIndex: hex(i),
    transactionHash: word(n * 100 + i),
  };
  const transaction = {
    ...shared, type: '0x2', from: env.BASE_SPONSOR, to: env.BASE_COLLECTION,
    hash: shared.transactionHash, value: '0x0', chainId: '0x2105',
  };
  const receipt = {
    ...transaction, status: '0x1', gasUsed: hex(50_000), effectiveGasPrice: hex(200_000_000_000),
    l1Fee: '0x9', operatorFeeScalar: '0x2', operatorFeeConstant: '0x3',
    logs: tokens.map((token, index) => ({
      ...shared, logIndex: hex(i * 10 + index), removed: false, data: '0x',
      address: env.BASE_COLLECTION, topics: [transfer, word(0), word(123), word(token)],
    })),
  };
  return { transaction, receipt };
}

function mock(t) {
  const state = { chain: '0x2105', head: 101, items: [mint(100)], calls: [], change: () => {} };
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, env.BASE_RPC_URL);
    assert.equal(init.redirect, 'manual');
    const { method, params, id } = JSON.parse(init.body);
    state.calls.push({ method, params });
    const [arg, full] = params;
    const block = arg === 'finalized' ? state.head : Number(arg);
    const items = state.items.filter(entry => entry.transaction.blockNumber === hex(block));
    let result;
    switch (method) {
      case 'eth_chainId': result = state.chain; break;
      case 'eth_getBlockByNumber':
        result = { ...header(block), transactions: items.map(item => full ? item.transaction : item.transaction.hash) };
        break;
      case 'eth_getBlockReceipts': result = items.map(item => item.receipt); break;
      case 'eth_getLogs':
        assert.equal(arg.address, env.BASE_COLLECTION);
        assert.deepEqual(arg.topics, [transfer, word(0)]);
        result = state.items.flatMap(item => item.receipt.logs)
          .filter(log => Number(log.blockNumber) >= Number(arg.fromBlock) && Number(log.blockNumber) <= Number(arg.toBlock));
        break;
      default: assert.fail('Unexpected RPC method ' + method);
    }
    const reply = structuredClone({ jsonrpc: '2.0', id, result });
    state.change(method, reply, params);
    return Response.json(reply);
  });
  return state;
}

test('Base · exact Jovian fees once per direct transaction, multiple tokens, no transfers or third parties', async t => {
  const state = mock(t);
  const large = 2n ** 255n + 1n;
  const first = mint(100, 0, [0, large]);
  const second = mint(100, 1, [9]);
  delete second.receipt.operatorFeeConstant;
  delete second.receipt.operatorFeeScalar;
  const other = mint(100, 2, [10]);
  other.receipt.from = other.transaction.from = '0x' + 'c'.repeat(40);
  const indirect = mint(100, 3, [11]);
  indirect.receipt.to = indirect.transaction.to = other.transaction.from;
  const movement = mint(100, 4, [12, 13]);
  for (const log of movement.receipt.logs) log.topics[1] = word(456);
  movement.receipt.logs[1].topics[2] = word(0);
  state.items = [first, second, other, indirect, movement];
  state.change = (method, reply) => {
    if (method === 'eth_getLogs') reply.result.push(reply.result[0]);
  };
  assert.deepEqual(await scanBase(env, null), {
    cursor: checkpoint(101), through: timestamp + 101, mints: [
      { block: 100, hash: word(10000), time: timestamp + 100, wei: '10000000010000012', tokens: ['0', large.toString()] },
      { block: 100, hash: word(10001), time: timestamp + 100, wei: '10000000000000009', tokens: ['9'] },
    ],
  });
  assert.equal(state.calls[1].params[0], 'finalized');
});

test('Base · only canonical finalized checkpoints, no request beyond the head', async t => {
  const state = mock(t);
  const cursor = checkpoint(101);
  assert.deepEqual(await scanBase(env, cursor), { cursor, through: timestamp + 101, mints: [] });
  assert.equal(state.calls.length, 2);
  await assert.rejects(scanBase(env, { ...cursor, hash: word(7) }));
  await assert.rejects(scanBase(env, checkpoint(102)));
  await assert.rejects(scanBase({ ...env, BASE_START_BLOCK: '200' }, null));
  state.chain = hex(84532);
  await assert.rejects(scanBase(env, null));
  await assert.rejects(scanBase({ ...env, BASE_RPC_URL: 'http://rpc.example.test/' }, null));
});

test('Base · bounded scans stop at a complete block, then resume without a skipped fee', async t => {
  const state = mock(t);
  state.head = 3000;
  state.items = Array.from({ length: 14 }, (_, i) => mint(101 + i)).reverse();
  const first = await scanBase(env, checkpoint(100));
  assert.equal(first.mints.length, 12);
  assert.ok(state.calls.length <= 30);
  assert.equal(state.calls.find(call => call.method === 'eth_getLogs').params[0].toBlock, hex(1100));
  assert.deepEqual(first.cursor, checkpoint(112));
  assert.equal(first.through, timestamp + 112);
  const next = await scanBase(env, first.cursor);
  assert.deepEqual(next.mints.map(mint => mint.block), [113, 114]);
  assert.deepEqual(next.cursor, checkpoint(1112));
});

test('Base · incomplete or inconsistent evidence never advances a checkpoint', async t => {
  const state = mock(t);
  for (const corrupt of [
    item => { delete item.receipt.l1Fee; },
    item => { delete item.receipt.operatorFeeScalar; },
    item => { item.receipt.operatorFeeScalar = hex(2 ** 32); },
    item => { item.receipt.status = '0x0'; },
    item => { item.receipt.from = env.BASE_COLLECTION; },
    item => { item.transaction.value = '0x1'; },
    item => { item.receipt.type = item.transaction.type = '0x7e'; },
    item => { item.receipt.logs[0].removed = true; },
    item => { item.receipt.logs[0].blockHash = word(888); },
    item => { item.receipt.logs[0].transactionHash = word(999); },
  ]) {
    state.items = [mint(100)];
    corrupt(state.items[0]);
    await assert.rejects(scanBase(env, null), String(corrupt));
  }
  state.items = [mint(100, 0, [1, 2])];
  for (const [target, mutate] of [
    ['eth_getLogs', reply => reply.result.pop()],
    ['eth_getBlockReceipts', reply => reply.result.pop()],
    ['eth_getBlockByNumber', (reply, [id]) => { if (id === hex(101)) reply.result.hash = word(999); }],
    ['eth_getBlockByNumber', reply => { reply.result.timestamp = hex(timestamp - 1); }],
    ['eth_getLogs', reply => { reply.error = { code: -32005 }; }],
  ]) {
    state.change = (method, ...args) => { if (method === target) mutate(...args); };
    await assert.rejects(scanBase(env, null), String(mutate));
  }
});
