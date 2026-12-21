import { createRoute, z } from '@hono/zod-openapi';
import { category } from '../../analytics/telemetry.mjs';
import telemetry from '../../analytics/telemetry-v1.json' with { type: 'json' };
import { players } from '../docs/registry/pins.mjs';

const digest = z.string().regex(/^[0-9a-f]{64}$/);
const side = z.enum(['A', 'B']);
const timestamp = z.iso.datetime();
const kind = z.enum(['edition', 'track', 'author']);
export const catalogQuery = z.strictObject({
  edition: digest.optional(),
  archive: digest.optional(),
  node: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/).optional(),
  recording: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/).optional(),
  author: z.string().regex(/^[^\u0000-\u001f\u007f]{1,256}$/u).refine(value => !!value.trim()).optional(),
});
const period = z.enum(['live', 'today', '7d', '30d', '12m', 'all']);
export const liveQuery = z.strictObject({ period: period.optional() });

const credits = z.array(z.object({
  party: z.string(), role: z.string(), work: z.string().nullable(),
  name: z.string().nullable(), profile: z.string().nullable(),
}));
const track = z.object({ side, position: z.int(), title: z.string() });
const occurrence = track.extend({ recording: z.string().nullable(), credits });
const catalog = z.object({
  nodes: z.array(z.object({
    id: z.string(), origin: z.string(), status: z.string(), sampledAt: z.int().nullable(),
    authorizedUntil: timestamp.nullable(), renewedAt: timestamp.nullable(),
  })),
  editions: z.array(z.object({
    digest, title: z.string(), version: z.string(), profile: z.string(),
    trackCount: z.int(), occurrenceCount: z.int(), editionCredits: credits,
    replicas: z.array(z.object({
      node: z.string(), archive: digest, bytes: z.int(), codec: z.string(), url: z.string(), checkedAt: z.int(),
    })),
    tracks: z.array(z.union([occurrence, track.extend({ segments: z.array(occurrence) })])).optional(),
  })),
});
const counters = z.object({ listens: z.int(), downloads: z.int() });
const live = z.object({
  status: z.literal('live'), asOf: timestamp, period, totals: counters, unassigned: counters,
  deliveries: z.array(z.object({ id: z.string(), downloads: z.int() })),
  players: z.array(z.object({ id: z.string(), listens: z.int() })),
  series: z.array(counters.extend({ bucket: timestamp })),
  rows: z.array(counters.extend({ kind, id: z.string(), name: z.string(), detail: z.string(), growth: z.int() })),
});
const weekly = z.object({
  status: z.enum(['published', 'expired', 'disabled']),
  rows: z.array(z.object({ kind, id: z.string(), week: z.iso.date(), listens: z.int() })),
  downloads: z.array(z.object({
    kind: z.literal('edition'), id: z.string(), week: z.iso.date(), downloads: z.int(),
  })).optional(),
});
const finance = z.object({
  base: z.object({
    through: z.int(), stale: z.boolean(), copies: z.int(), target: z.int(), wei: z.string(),
    spentMicroEur: z.int(), approvedCents: z.int().nullable(), remainingMicroEur: z.int().nullable(),
  }).nullable(),
  cloudflare: z.object({
    updated: z.int(), stale: z.boolean(), pending: z.boolean(),
    totals: z.array(z.object({ currency: z.string(), cents: z.int() })),
  }).nullable(),
});

export const playBody = z.strictObject({ archive: digest, side, position: z.int().min(1).max(9) });
export const deliveryBody = z.strictObject({
  archive: digest, origin: z.string(), time: z.int(), nonce: digest, signature: digest,
});
// Keep category and platform combinations in the shared browser/native vocabulary.
export const eventBody = z.strictObject({
  schemaVersion: z.literal(telemetry.properties.schemaVersion.const),
  product: z.string(), event: z.string(), platform: z.string(), distribution: z.string(),
  completionPolicyVersion: z.literal(telemetry.properties.completionPolicyVersion.const).optional(),
}).refine(data => !!category(data)).openapi({ oneOf: telemetry.oneOf, anyOf: telemetry.anyOf });

const json = schema => ({ 'application/json': { schema } });
const body = schema => ({ required: true, description: 'UTF-8 JSON, at most 512 bytes.', content: json(schema) });
const unavailable = { description: 'Service unavailable' };
const invalid = { description: 'Invalid request' };
const forbidden = { description: 'Origin, privacy control or eligibility check failed' };
const limited = { description: 'Rate limit reached' };
const accepted = { description: 'Accepted' };
const catalogError = json(z.object({ error: z.string() }));
const analytics = ['Analytics'];
const player = z.object({ Origin: z.enum(players.map(p => p.origin)) });
const eventErrors = { 403: forbidden, 404: { description: 'Collection disabled or unknown URL' } };

export const publicRoutes = [
  createRoute({
    method: 'get', path: '/api/registry/v1/catalog', operationId: 'getCatalog', tags: ['Registry'],
    request: { query: catalogQuery },
    responses: {
      200: { description: 'Public nodes, editions and eligible replicas', content: json(catalog) },
      400: { ...invalid, content: catalogError }, 503: { ...unavailable, content: catalogError },
    },
  }),
  createRoute({
    method: 'get', path: '/api/finance/summary', operationId: 'getFinanceSummary', tags: ['Finance'],
    responses: { 200: { description: 'Public cost snapshots. Unavailable sources are null.', content: json(finance) } },
  }),
  createRoute({
    method: 'get', path: '/api/analytics/live', operationId: 'getLiveCounts', tags: analytics,
    request: { query: liveQuery },
    responses: {
      200: { description: 'Public listens and downloads by period', content: json(live) },
      400: invalid, 503: unavailable,
    },
  }),
  createRoute({
    method: 'get', path: '/api/analytics/weekly', operationId: 'getWeeklyCounts', tags: analytics,
    responses: { 200: { description: 'Closed UTC weeks', content: json(weekly) }, 503: unavailable },
  }),
  createRoute({
    method: 'get', path: '/api/analytics/metrics', operationId: 'getOpenMetrics', tags: analytics,
    responses: {
      200: { description: 'Public counters', content: { 'application/openmetrics-text': { schema: z.string() } } },
      503: unavailable,
    },
  }),
  createRoute({
    method: 'post', path: '/api/analytics/play', operationId: 'recordPlay', tags: analytics,
    request: { headers: player, body: body(playBody) },
    responses: { 204: accepted, 400: invalid, 403: forbidden, 429: limited, 503: unavailable },
  }),
  createRoute({
    method: 'options', path: '/api/analytics/play', operationId: 'preflightPlay', tags: analytics,
    request: { headers: player }, responses: { 204: accepted, 400: invalid, 403: forbidden },
  }),
  createRoute({
    method: 'post', path: '/api/analytics/delivery', operationId: 'recordDelivery', tags: analytics,
    description: 'Signed delivery report from an authorized node.',
    request: { body: body(deliveryBody) },
    responses: {
      204: accepted, 400: invalid, 403: forbidden, 409: { description: 'Nonce already used' }, 503: unavailable,
    },
  }),
  createRoute({
    method: 'post', path: '/api/analytics/events/v1', operationId: 'recordEvent', tags: analytics,
    description: 'Anonymous opt-in telemetry. Web clients must provide a matching Origin. Native clients omit it.',
    request: { headers: z.object({ Origin: z.string().optional() }), body: body(eventBody) },
    responses: {
      204: accepted, 400: invalid, ...eventErrors, 413: { description: 'Body exceeds 512 bytes' },
      415: { description: 'Expected uncompressed JSON' }, 429: limited, 503: unavailable,
    },
  }),
  createRoute({
    method: 'options', path: '/api/analytics/events/v1', operationId: 'preflightEvent', tags: analytics,
    request: { headers: z.object({
      Origin: z.string(), 'Access-Control-Request-Method': z.literal('POST'),
      'Access-Control-Request-Headers': z.string().regex(/^content-type$/i),
    }) },
    responses: { 204: accepted, ...eventErrors },
  }),
];
