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
const sender = 'accesso@auth.dottape.dev';
const config = {
  ...source,
  d1_databases: [{ binding: 'DB', database_name: 'dottape-community', database_id: database }],
  send_email: [{ name: 'MAILER', allowed_sender_addresses: [sender] }],
  vars: {
    MAIL_FROM: sender, COMMUNITY_PILOT_RFC: '0006',
    GITHUB_DISCUSSION_ID_0006: 'D_kwDOWS7s984AsGkb',
  },
  triggers: { crons: ['*/5 * * * *'] },
};
writeFileSync(new URL('.env.community.wrangler.json', directory), JSON.stringify(config, null, 2) + '\n', { mode: 0o600 });
