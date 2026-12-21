import { scanBase } from './base.mjs';
import { readBilling } from './cloudflare.mjs';

const day = 86400;
const minute = seconds => seconds - seconds % 60;

async function prices(mints) {
  const rates = new Map();
  if (!mints.length) return rates;
  const buckets = mints.map(mint => minute(mint.time));
  const start = Math.min(...buckets), end = Math.max(...buckets) + 60;
  if (end - start > 300 * 60 || end > Date.now() / 1000) throw new Error('Invalid price interval');
  const url = new URL('https://api.exchange.coinbase.com/products/ETH-EUR/candles');
  url.search = new URLSearchParams({ granularity: '60', start: new Date(start * 1000).toISOString(),
    end: new Date(end * 1000).toISOString() });
  const result = await fetch(url.href, { redirect: 'manual', signal: AbortSignal.timeout(8000) });
  if (!result.ok) throw new Error('Price service unavailable');
  for (const [time, , , , close] of await result.json()) {
    if (!buckets.includes(time)) continue;
    const cents = Math.round(close * 100);
    if (!Number.isSafeInteger(cents) || cents <= 0 || close !== cents / 100 || rates.has(time)) {
      throw new Error('Invalid ETH price');
    }
    rates.set(time, cents);
  }
  if (buckets.some(time => !rates.has(time))) throw new Error('Missing ETH price');
  return rates;
}

// A changed payer, collection, account or selection must never inherit a previous total.
async function scope(env, source) {
  const parts = source === 'base'
    ? [env.BASE_COLLECTION?.toLowerCase(), env.BASE_SPONSOR?.toLowerCase(), env.BASE_START_BLOCK]
    : [env.CF_BILLING_ACCOUNT_ID, env.CF_BILLING_ITEMS];
  if (parts.some(value => !value)) return null;
  const bytes = new TextEncoder().encode(JSON.stringify([source, ...parts]));
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].join('-');
}

async function current(db, key) {
  const row = await db.prepare('SELECT * FROM finance_reports WHERE scope = ?').bind(key).first();
  return row && { ...row, snapshot: JSON.parse(row.snapshot) };
}

async function advance(env, key, last, writes, scan) {
  const { cursor, through, mints } = await scan(env, last?.cursor ?? null);
  const rates = await prices(mints);
  let wei = BigInt(last?.wei ?? 0), cost = BigInt(last?.cost ?? 0), copies = last?.copies ?? 0;
  for (const mint of mints) {
    const cents = rates.get(minute(mint.time));
    wei += BigInt(mint.wei);
    cost += BigInt(mint.wei) * BigInt(cents);
    copies += mint.tokens.length;
    writes.push(env.FINANCE_DB.prepare('INSERT INTO mint_receipts VALUES (?,?,?,?,?,?)')
      .bind(key, mint.hash, mint.block, mint.time, mint.wei, cents));
    writes.push(env.FINANCE_DB.prepare('INSERT INTO funded_tokens SELECT ?, value, ? FROM json_each(?)')
      .bind(key, mint.hash, JSON.stringify(mint.tokens)));
  }
  return { cursor, through, wei: String(wei), cost: String(cost), copies };
}

async function refresh(env, source, scan) {
  const db = env.FINANCE_DB;
  const key = await scope(env, source);
  if (!key) throw new Error('Incomplete configuration');
  const previous = await current(db, key);
  const now = Math.floor(Date.now() / 1000);
  if (source === 'cloudflare' && previous && now - previous.updated < day) return;
  const writes = [];
  const snapshot = source === 'base'
    ? await advance(env, key, previous?.snapshot, writes, scan)
    : await readBilling(env);
  // A concurrent writer makes revision NULL, rejecting the entire atomic batch.
  writes.push(db.prepare(`INSERT INTO finance_reports VALUES (?, 1, ?, ?)
    ON CONFLICT(scope) DO UPDATE SET updated=excluded.updated, snapshot=excluded.snapshot,
      revision=CASE WHEN revision=? THEN revision+1 END`)
    .bind(key, now, JSON.stringify(snapshot), previous?.revision ?? 0));
  await db.batch(writes);
}

export async function syncFinance(env, scan = scanBase) {
  if (!env.FINANCE_DB) return;
  const sources = [];
  if (env.BASE_RPC_URL) sources.push('base');
  if (env.CF_BILLING_TOKEN) sources.push('cloudflare');
  const results = await Promise.allSettled(sources.map(source => refresh(env, source, scan)));
  const failed = sources.filter((_, i) => results[i].status === 'rejected');
  if (failed.length) throw new Error('Open Finance refresh failed for ' + failed.join(', '));
}

// cost is wei × euro cents per ETH. Round once to a millionth of a euro.
function microEuros(cost) {
  return Number((BigInt(cost) + 5n * 10n ** 13n) / 10n ** 14n);
}

async function report(env, source) {
  if (!env.FINANCE_DB || !(source === 'base' ? env.BASE_RPC_URL : env.CF_BILLING_TOKEN)) return null;
  const key = await scope(env, source);
  const row = key && await current(env.FINANCE_DB, key);
  if (!row) return null;
  const { snapshot, updated } = row;
  const now = Date.now() / 1000;
  if (source === 'cloudflare') {
    return { updated, stale: now - updated > day + 3600, totals: snapshot.totals, pending: snapshot.pending };
  }
  const { through, copies, wei, cost } = snapshot;
  const spentMicroEur = microEuros(cost);
  if (!Number.isSafeInteger(spentMicroEur)) return null;
  const approvedCents = /^[1-9]\d{0,9}$/.test(env.BASE_BUDGET_CENTS ?? '') ? Number(env.BASE_BUDGET_CENTS) : null;
  return { through, stale: now - through > 3600, copies, target: 100000, wei, spentMicroEur,
    approvedCents, remainingMicroEur: approvedCents === null ? null : approvedCents * 10000 - spentMicroEur };
}

export async function summary(env) {
  const [base, cloudflare] = await Promise.all(['base', 'cloudflare'].map(source => report(env, source).catch(() => null)));
  return { base, cloudflare };
}
