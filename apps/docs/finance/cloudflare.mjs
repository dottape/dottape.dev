// Billing history covers an account. Descriptions and domain names are not proof
// of attribution. Select private item IDs unless the whole account is dedicated.
function requireData(ok) {
  if (!ok) throw new Error('Invalid or incomplete Cloudflare billing data');
}

async function history(account, token) {
  const rows = new Map();
  let total;
  for (let page = 1; page <= 10; page++) {
    const url = 'https://api.cloudflare.com/client/v4/accounts/' + account +
      '/billing/history?per_page=50&page=' + page;
    const response = await fetch(url, {
      method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(8000),
      headers: { Authorization: 'Bearer ' + token },
    });
    requireData(response.ok);
    const { success, result, result_info: info } = await response.json();
    requireData(success === true && Array.isArray(result) && info?.page === page &&
      info.count === result.length && Number.isSafeInteger(info.total_count) && info.total_count >= 0);
    total ??= info.total_count;
    requireData(total === info.total_count && total <= 500 && result.length <= 50);
    for (const row of result) {
      // A repeated ID may indicate that new charges shifted page boundaries.
      requireData(typeof row?.id === 'string' && row.id.trim() && !rows.has(row.id));
      rows.set(row.id, row);
    }
    if (rows.size === total) return rows;
    requireData(rows.size < total && result.length > 0);
  }
  throw new Error('Incomplete Cloudflare billing history');
}

function references(row) {
  return new Set([row.invoice_id, row.source_invoice_id, row.external_invoice_id, row.receipt_id]
    .filter(value => typeof value === 'string' && value.trim()));
}

function chargeCents(row) {
  if (row.type !== 'charge' || row.status !== 'paid' || row.amount_to_pay !== 0 ||
      !['EUR', 'GBP', 'USD'].includes(row.currency) || typeof row.amount !== 'number' ||
      /refund|revers|credit|chargeback|void/i.test(row.action ?? '')) return null;
  const cents = Math.round(row.amount * 100);
  return Number.isSafeInteger(cents) && cents > 0 && cents / 100 === row.amount ? cents : null;
}

export async function readBilling(env) {
  const { CF_BILLING_ACCOUNT_ID: account, CF_BILLING_TOKEN: token, CF_BILLING_ITEMS: items } = env;
  requireData(typeof account === 'string' && /^[a-f0-9]{32}$/i.test(account) &&
    typeof token === 'string' && token.trim() && typeof items === 'string');
  const selected = items === 'dedicated-account' ? null : new Set(items.split(',').map(id => id.trim()));
  if (selected) for (const id of selected) requireData(/^[a-zA-Z0-9_-]+$/.test(id) && id !== 'dedicated-account');

  // Do not leak provider error bodies or request details via thrown errors.
  const rows = await history(account, token).catch(() => {
    throw new Error('Invalid or incomplete Cloudflare billing data');
  });
  // A second record may be a refund or adjustment, even outside the allowlist.
  // Withhold the affected charge until the invoice is reconciled.
  const uses = new Map();
  for (const row of rows.values()) {
    for (const ref of references(row)) uses.set(ref, (uses.get(ref) ?? 0) + 1);
  }
  const sums = new Map();
  let pending = false;
  for (const id of selected ?? rows.keys()) {
    const row = rows.get(id);
    const cents = row && chargeCents(row);
    const refs = row ? [...references(row)] : [];
    if (!cents || !refs.length || refs.some(ref => uses.get(ref) > 1)) {
      pending = true;
      continue;
    }
    const sum = (sums.get(row.currency) ?? 0) + cents;
    requireData(Number.isSafeInteger(sum));
    sums.set(row.currency, sum);
  }
  const totals = [...sums.keys()].sort().map(currency => ({ currency, cents: sums.get(currency) }));
  return { totals, pending };
}
