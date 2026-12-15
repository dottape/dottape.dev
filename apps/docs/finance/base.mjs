// Finalized, direct, zero-value ERC-721 mints on Base Mainnet only. The configured
// RPC must supply complete eth_getLogs results and support eth_getBlockReceipts.
const transfer = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const zero = '0x' + '0'.repeat(64);
const jovian = 1764691201;
const hex = number => '0x' + number.toString(16);

function requireData(ok) {
  if (!ok) throw new Error('Invalid or incomplete Base data');
}

function bytes(value, length = 32) {
  requireData(typeof value === 'string' && value.length === 2 + 2 * length && /^0x[0-9a-f]+$/i.test(value));
  return value.toLowerCase();
}

function quantity(value, bits = 256) {
  requireData(typeof value === 'string' && /^0x(?:0|[1-9a-f][0-9a-f]{0,63})$/i.test(value));
  const result = BigInt(value);
  requireData(result < 1n << BigInt(bits));
  return result;
}

const number = value => Number(quantity(value, 53));

function client(url) {
  const endpoint = new URL(url);
  requireData(endpoint.protocol === 'https:' && !endpoint.username && !endpoint.password);
  let count = 0;
  return async (method, params) => {
    const id = ++count;
    requireData(id <= 30);
    const response = await fetch(endpoint.href, {
      method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10_000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
    });
    requireData(response.status === 200 && response.body);
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let text = '', size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      requireData(size <= 8 * 1024 * 1024);
      text += decoder.decode(chunk, { stream: true });
    }
    const result = JSON.parse(text + decoder.decode());
    requireData(result.jsonrpc === '2.0' && result.id === id && !result.error && result.result != null);
    return result.result;
  };
}

async function header(rpc, block, full = false) {
  const data = await rpc('eth_getBlockByNumber', [block === 'finalized' ? block : hex(block), full]);
  const height = number(data.number), time = number(data.timestamp);
  requireData(time >= jovian && (block === 'finalized' || height === block));
  return { block: height, hash: bytes(data.hash), time, transactions: data.transactions };
}

function fee(receipt) {
  // Jovian changed the scalar multiplier. Both fields are omitted when both are zero.
  // https://specs.optimism.io/protocol/jovian/exec-engine.html
  const gas = quantity(receipt.gasUsed, 64);
  const price = quantity(receipt.effectiveGasPrice);
  requireData(gas > 0n && price > 0n);
  const { operatorFeeScalar, operatorFeeConstant } = receipt;
  const operator = operatorFeeScalar === undefined && operatorFeeConstant === undefined ? 0n :
    gas * quantity(operatorFeeScalar, 32) * 100n + quantity(operatorFeeConstant, 64);
  return String(gas * price + quantity(receipt.l1Fee) + operator);
}

// Ignore unrelated receipt logs, including transfers and burns. Normalize exact
// duplicates but reject conflicting events at the same position in a block.
function collect(events, log, collection) {
  if (bytes(log.address, 20) !== collection || log.topics[0]?.toLowerCase() !== transfer ||
      log.topics[1]?.toLowerCase() !== zero) return;
  requireData(log.topics.length === 4 && log.data === '0x' && (log.removed === undefined || log.removed === false));
  const recipient = bytes(log.topics[2]);
  requireData(recipient.startsWith('0x' + '0'.repeat(24)) && recipient !== zero);
  const token = BigInt(bytes(log.topics[3])).toString();
  const index = number(log.logIndex);
  const value = [bytes(log.blockHash), bytes(log.transactionHash), number(log.transactionIndex), recipient, token].join(':');
  requireData(!events.has(index) || events.get(index) === value);
  events.set(index, value);
  return token;
}

async function inspect(rpc, height, expected, scan) {
  const { collection, sponsor, mints, seenTokens, seenTransactions } = scan;
  const { block, hash, time, transactions } = await header(rpc, height, true);
  requireData(Array.isArray(transactions));
  const receipts = await rpc('eth_getBlockReceipts', [hex(block)]);
  requireData(Array.isArray(receipts) && receipts.length === transactions.length);
  const actual = new Map();
  for (const receipt of receipts) {
    const index = number(receipt.transactionIndex);
    const tx = transactions[index];
    const id = bytes(receipt.transactionHash);
    requireData(!seenTransactions.has(id) && tx && bytes(tx.hash) === id && number(tx.transactionIndex) === index &&
      number(receipt.blockNumber) === block && bytes(receipt.blockHash) === hash &&
      number(tx.blockNumber) === block && bytes(tx.blockHash) === hash && Array.isArray(receipt.logs));
    seenTransactions.add(id);
    const tokens = new Set();
    for (const log of receipt.logs) {
      const token = collect(actual, log, collection);
      if (token === undefined) continue;
      requireData(number(log.blockNumber) === block && bytes(log.blockHash) === hash &&
        number(log.transactionIndex) === index && bytes(log.transactionHash) === id);
      tokens.add(token);
    }
    if (!tokens.size) continue;
    requireData(number(receipt.status) === 1 && bytes(tx.from, 20) === bytes(receipt.from, 20) &&
      (tx.to === null ? receipt.to === null : bytes(tx.to, 20) === bytes(receipt.to, 20)));
    if (tx.from.toLowerCase() !== sponsor || tx.to?.toLowerCase() !== collection) continue;
    requireData(quantity(tx.value) === 0n && [0, 1, 2].includes(number(tx.type)) &&
      number(tx.type) === number(receipt.type) && number(tx.chainId) === 8453);
    for (const token of tokens) {
      requireData(!seenTokens.has(token));
      seenTokens.add(token);
    }
    mints.push({ hash: id, block, time, wei: fee(receipt), tokens: [...tokens] });
  }
  requireData(expected.size === actual.size);
  for (const [index, event] of expected) requireData(actual.get(index) === event);
  return { block, hash, time };
}

export async function scanBase(env, cursor) {
  const collection = bytes(env.BASE_COLLECTION, 20);
  const sponsor = bytes(env.BASE_SPONSOR, 20);
  requireData(collection !== sponsor && ![collection, sponsor].includes('0x' + '0'.repeat(40)));
  requireData(typeof env.BASE_START_BLOCK === 'string' && /^(0|[1-9]\d*)$/.test(env.BASE_START_BLOCK));
  const start = Number(env.BASE_START_BLOCK);
  requireData(Number.isSafeInteger(start));
  const rpc = client(env.BASE_RPC_URL);
  requireData(number(await rpc('eth_chainId', [])) === 8453);
  const head = await header(rpc, 'finalized');
  if (cursor) {
    requireData(Number.isSafeInteger(cursor.block) && cursor.block >= start && cursor.block <= head.block);
    const previous = cursor.block === head.block ? head : await header(rpc, cursor.block);
    requireData(previous.hash === bytes(cursor.hash));
    if (cursor.block === head.block) return { cursor, through: head.time, mints: [] };
  }
  const from = cursor ? cursor.block + 1 : start;
  requireData(from <= head.block);
  const to = Math.min(head.block, from + 999);
  const anchor = to === head.block ? head : await header(rpc, to);
  const logs = await rpc('eth_getLogs', [{
    address: collection, topics: [transfer, zero], fromBlock: hex(from), toBlock: hex(to),
  }]);
  requireData(Array.isArray(logs) && logs.length < 10_000);
  const blocks = new Map();
  for (const log of logs) {
    const block = number(log.blockNumber);
    requireData(block >= from && block <= to);
    const events = blocks.get(block) ?? new Map();
    if (collect(events, log, collection) !== undefined) blocks.set(block, events);
  }
  // At most six fixed requests and two per active block. Never advance past
  // a partially inspected block, even if it includes multiple mint transactions.
  const scan = { collection, sponsor, mints: [], seenTokens: new Set(), seenTransactions: new Set() };
  let end = anchor;
  const heights = [...blocks.keys()].sort((a, b) => a - b);
  for (const height of heights.slice(0, 12)) {
    const verified = await inspect(rpc, height, blocks.get(height), scan);
    if (height === anchor.block) requireData(verified.hash === anchor.hash && verified.time === anchor.time);
    else requireData(verified.time < anchor.time);
    if (heights.length > 12) end = verified;
  }
  const confirmation = await header(rpc, anchor.block);
  requireData(confirmation.hash === anchor.hash && confirmation.time === anchor.time);
  return { cursor: { block: end.block, hash: end.hash }, through: end.time, mints: scan.mints };
}
