import { z } from '@hono/zod-openapi';
import { botConfigured } from './github-app.mjs';

export const rfcs = Array.from({ length: 18 }, (_, i) => String(i + 1).padStart(4, '0'));

export const threadQuery = z.object({ rfc: z.enum(rfcs).optional() });

export function requestedRFC(url) {
  const values = url.searchParams.getAll('rfc');
  if (!values.length) return '0006';
  return values.length === 1 && threadQuery.safeParse({ rfc: values[0] }).success ? values[0] : null;
}

// Topics are deployment settings. Clients choose an RFC, never a GitHub node ID.
export function mirrors(env) {
  const topics = new Map();
  if (!botConfigured(env)) return topics;
  const seen = new Set();
  for (const rfc of rfcs) {
    if (env.COMMUNITY_PILOT_RFC !== undefined && rfc !== env.COMMUNITY_PILOT_RFC) continue;
    const id = env['GITHUB_DISCUSSION_ID_' + rfc] ?? (rfc === '0006' ? env.GITHUB_DISCUSSION_ID : undefined);
    if (!id) continue;
    if (typeof id !== 'string' || /\s/.test(id) || seen.has(id)) throw new Error('Invalid RFC mirror configuration');
    seen.add(id);
    topics.set(rfc, id);
  }
  return topics;
}
