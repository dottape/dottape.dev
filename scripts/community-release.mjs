// Generate a private, ignored Wrangler configuration from the versioned static config.
// The production database must already exist and have all approved migrations.
import { readFileSync, writeFileSync } from 'node:fs';
const directory = new URL('../apps/docs/', import.meta.url);
const database = process.env.DOTTAPE_D1_ID;
if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(database ?? '')) {
  throw new Error('Provide DOTTAPE_D1_ID for the migrated dottape-community database.');
}
const source = JSON.parse(readFileSync(new URL('wrangler.jsonc', directory), 'utf8'));
if (source.name !== 'dottape-docs' || source.routes[0]?.pattern !== 'dottape.dev') throw new Error('Unexpected Worker');
const service = process.env.DOTTAPE_EMAILFLARE_SERVICE;
const registry = process.env.DOTTAPE_REGISTRY_ID;
if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(registry ?? '') || registry === database) {
  throw new Error('Provide DOTTAPE_REGISTRY_ID for the separate demo registry database.');
}
if (service !== undefined && !/^[a-z0-9][a-z0-9-]{0,62}$/.test(service)) {
  throw new Error('DOTTAPE_EMAILFLARE_SERVICE must be a Worker name.');
}
const sender = 'login@auth.dottape.dev';
const telemetry = process.env.DOTTAPE_TELEMETRY === 'enabled';
const config = {
  ...source, main: './identity-worker.mjs',
  rules: [{ type: 'Text', globs: ['**/blueprint.css'], fallthrough: true }],
  d1_databases: [
    { binding: 'DB', database_name: 'dottape-community', database_id: database },
    { binding: 'REGISTRY', database_name: 'dottape-registry', database_id: registry },
  ],
  services: [
    ...(service ? [{ binding: 'LOGIN_MAIL', service, entrypoint: 'DotTapeLogin' }] : []),
    { binding:'COMMUNITY_STATS', service:'dottape-openheard' },
    { binding:'NODE_VERIFIER', service:'dottape-admission-verifier' },
  ],
  ...(telemetry && {analytics_engine_datasets:[{binding:'TELEMETRY_PRODUCTION',dataset:'dottape_events_v1'}]}),
  ratelimits: [...source.ratelimits,
    ...(telemetry ? [{name:'TELEMETRY_LIMIT',namespace_id:'19777',simple:{limit:120,period:60}}] : []), {name:'NODE_LIMIT',namespace_id:'19765',simple:{limit:20,period:60}}],
  ...(!service && { send_email: [{ name: 'MAILER', allowed_sender_addresses: [sender] }] }),
  vars: {
    ...(!service && { MAIL_FROM: sender }),
    ...(telemetry && {TELEMETRY_ENV:'production',TELEMETRY_READ_DATASET:'dottape_events_v1',TELEMETRY_READ_FROM:'2026-12-20'}),
    ...(process.env.OBS_ACCOUNTS === 'enabled' && {OBS_ACCOUNTS:'enabled'}),
    NODE_INTAKE: 'on',
    COMMUNITY_PILOT_RFC: '0006',
    COMMUNITY_WALLET_LOGIN: 'false',
    COMMUNITY_BOARD: 'openheard',
  },
  triggers: { crons: ['*/5 * * * *'] },
};
writeFileSync(new URL('.env.community.wrangler.json', directory), JSON.stringify(config, null, 2) + '\n', { mode: 0o600 });
