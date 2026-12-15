import { readFileSync } from 'node:fs';
import { registry } from './registry.mjs';
import { localTransport } from './probe.mjs';
import { openAnalytics, openMetrics } from '../../apps/docs/analytics.mjs';

const [command, dbPath, ...args] = process.argv.slice(2);
if (!dbPath) throw new Error('Provide an isolated local SQLite path.');
const service = { id: 'unstream', operator: 'unstream', purpose: 'node', origin: 'https://tapes.unstream.app' };
const archive = 'b3e99ddd02e0ad0f36ccd891ab975b82083e20c3379d0ef3f5e09b9ccbd493b7';
const registryDb = registry({
  path: dbPath,
  transport: command === 'check' ? localTransport(service.origin, Number(args[0])) : undefined,
});
try {
  if (command === 'issue') {
    process.stdout.write(registryDb.challenge(service));
  } else if (command === 'check') {
    await registryDb.verify(service.id);
    const state = await registryDb.poll(service.id);
    if (state !== 'ready') throw new Error('Node is ' + state);
    const edition = await registryDb.publish(readFileSync(args[1]), {
      node: service.id, archive, visibility: 'public', published: true,
      index: true, host: true, download: true, until: Date.now() + 3600000,
    });
    await registryDb.probe(service.id, archive);
    console.log(JSON.stringify({ simulation: true, state, ...registryDb.details(edition) }, null, 2));
  } else if (command === 'lookup') {
    const [field, value] = args;
    if (field && (!['edition','node','recording','author','archive'].includes(field) || !value)) {
      throw new Error('Expected an exact catalog filter.');
    }
    console.log(JSON.stringify(registryDb.lookup(field ? { [field]: value } : {}), null, 2));
  } else if (command === 'analytics') {
    const rows = openAnalytics(JSON.parse(readFileSync(args[0], 'utf8')), registryDb.eligible);
    process.stdout.write(args[1] === 'metrics' ? openMetrics(rows) : JSON.stringify(rows, null, 2) + '\n');
  } else throw new Error('Expected issue, check, lookup or analytics.');
} finally {
  registryDb.close();
}
