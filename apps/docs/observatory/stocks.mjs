import { catalog } from '../registry/catalog.mjs';
import { day } from './properties.mjs';

const stock = (source, unit, quality, description) => ({
  source, category:'ecosystem', kind:'gauge', aggregation:'last', unit, quality, description,
});
export const definitions = {
  accounts_registered: stock('accounts','accounts','estimated',
    'Current account records, rounded down to tens. Small stocks are withheld.'),
  accounts_email_verified: stock('accounts','accounts','estimated',
    'Accounts with the email verification flag, rounded down to tens. Both cohorts must meet the publication threshold.'),
  catalog_public_tapes: stock('catalog','editions','observed',
    'Distinct public demo editions listed with a ready replica at the daily catalog check.'),
};

// Only fixed, disclosure-limited counts cross the identity database boundary.
// A false verification flag is not necessarily a pending signup (e.g. wallets).
const accountSnapshot = `
  WITH counts AS (
    SELECT COUNT(*) AS total,
      COUNT(CASE WHEN emailVerified=1 THEN 1 END) AS verified,
      COUNT(CASE WHEN emailVerified=0 THEN 1 END) AS unverified
    FROM "user"
  )
  SELECT CASE WHEN total>=?1 THEN (total/10)*10 END AS registered,
    CASE WHEN verified+unverified=total AND verified>=?1 AND unverified>=?1
      THEN (verified/10)*10 END AS email_verified
  FROM counts`;

export async function collectAccounts({ env, now, since }) {
  const start = Math.floor(now/day)*day;
  if (env.OBS_ACCOUNTS !== 'enabled' || since >= start) return {observations:[]};
  const minimum = Number(env.OBS_THRESHOLD ?? 10);
  if (!Number.isSafeInteger(minimum) || minimum < 0) throw new Error('Invalid account threshold');
  const threshold = Math.max(10,Math.ceil(minimum/10)*10);
  const counts = await env.DB.prepare(accountSnapshot).bind(threshold).first();
  const observations = [];
  for (const key of ['registered','email_verified']) {
    const value = counts[key];
    if (value === null) continue;
    if (!Number.isSafeInteger(value) || value < threshold || value%10 ||
        (key === 'email_verified' && counts.registered-value < threshold)) {
      throw new Error('Invalid account aggregate');
    }
    observations.push({ metric:'accounts_'+key, start, end:start+day, value });
  }
  return {observations, partial:observations.length < 2};
}

export async function collectCatalog({ env, now }) {
  const start = Math.floor(now/day)*day;
  // Call the same in-process projection used by the public API, with no filters.
  const response = await catalog(new Request('https://dottape.dev/api/registry/v1/catalog'),env.REGISTRY,now);
  if (!response.ok) throw new Error('Catalog unavailable');
  const { editions } = await response.json();
  const value = new Set(editions.map(edition => edition.digest)).size;
  return {observations:[{metric:'catalog_public_tapes',start,end:start+day,value}]};
}
