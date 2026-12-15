// Operator-side only. Generate a reviewed demo seed, never a public enrollment API.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { demos, nodes } from '../../apps/docs/registry/pins.mjs';
import { registry } from './registry.mjs';
import { readPublicTape } from './metadata.mjs';

const [command, directory, unstreamPath] = process.argv.slice(2);
if (!directory || !['issue', 'verify', 'seed'].includes(command)) {
  throw new Error('Use issue, verify or seed with a private working directory.');
}
mkdirSync(directory, { recursive: true, mode: 0o700 });
const file = name => resolve(directory, name);
const save = (name, data) => writeFileSync(file(name), data, { mode: 0o600 });
const path = file('admission.sqlite');
const db = registry({ path, transport: (url, options) => {
  if (!nodes.some(n => new URL(url).origin === n.origin)) throw new Error('Unknown origin.');
  return fetch(url, options);
} });

try {
  if (command === 'issue') {
    for (const n of nodes) {
      save(n.id + '.txt', db.challenge({ ...n, operator: n.id, purpose: 'node' }));
    }
  } else if (command === 'verify') {
    for (const n of nodes) {
      await db.verify(n.id);
      if (await db.poll(n.id) !== 'ready') throw new Error('Node not ready.');
      console.log(n.origin, 'verified');
    }
    const files = ['examples/harbour-lights/harbour-lights.tape',
      'examples/harbour-lights-illustrated/harbour-lights-illustrated.tape', unstreamPath];
    for (const [index, demo] of demos.entries()) {
      const bytes = readFileSync(files[index]);
      const tape = await readPublicTape(bytes);
      if (tape.version !== '0.1' || tape.archiveDigest !== demo.archive || tape.editionDigest !== demo.edition ||
          tape.bytes !== demo.bytes || tape.title !== demo.title) throw new Error('Unapproved archive.');
      save(demo.archive + '.tape', bytes);
      save(demo.archive + '.json', JSON.stringify({
        sha256: demo.archive, bytes: demo.bytes, etag: createHash('md5').update(bytes).digest('hex'),
      }));
    }
  } else {
    for (const n of nodes) {
      if (await db.poll(n.id) !== 'ready') throw new Error('Node not ready.');
      for (const demo of demos) {
        const bytes = readFileSync(file(demo.archive + '.tape'));
        await db.publish(bytes, { node: n.id, archive: demo.archive, index: true, host: true, download: true,
          published: true, visibility: 'public', until: Date.now() + 30 * 86400000 });
        await db.probe(n.id, demo.archive);
        console.log(n.id, demo.archive, 'verified');
      }
    }
    if (db.lookup().length !== nodes.length * demos.length) throw new Error('Incomplete demo set.');
  }
} finally {
  db.close();
}

if (command === 'seed') {
  // Fixed schema and values from pinned archives. SQLite quotes each literal. No audio or pending proofs.
  const source = new DatabaseSync(path, { readOnly: true });
  const sql = [];
  const renewal = [];
  try {
    for (const { id, origin } of nodes) {
      const { verified_until } = source.prepare('SELECT verified_until FROM services WHERE id=? AND origin=?').get(id, origin);
      renewal.push(`UPDATE services SET verified_until=${verified_until} WHERE id='${id}' AND origin='${origin}' AND purpose='node' AND verified_until>unixepoch()*1000 AND verified_until<${verified_until};`);
      for (const { archive } of demos) {
        const { grant_until, revision } = source.prepare('SELECT grant_until,revision FROM replicas WHERE node=? AND archive=?').get(id, archive);
        if (!/^[0-9a-f]{64}$/.test(revision)) throw new Error('Invalid revision.');
        renewal.push(`UPDATE replicas SET grant_until=${grant_until},revision='${revision}' WHERE node='${id}' AND archive='${archive}' AND grant_until>unixepoch()*1000 AND grant_until<${grant_until} AND analytics_from IS NULL AND EXISTS (SELECT 1 FROM services WHERE id='${id}' AND origin='${origin}' AND verified_until=${verified_until});`);
      }
    }
    for (const table of ['services', 'editions', 'parties', 'tracks', 'credits', 'archives', 'replicas']) {
      const fields = source.prepare('PRAGMA table_info(' + table + ')').all().map(row => row.name);
      const values = fields.map(key => 'quote(' + key + ')').join(',');
      const records = source.prepare('SELECT ' + values + ' FROM ' + table).all();
      for (let i = 0; i < records.length; i += 100) {
        const group = records.slice(i, i + 100).map(row => '(' + Object.values(row).join(',') + ')');
        sql.push('INSERT INTO ' + table + '(' + fields.join(',') + ') VALUES ' + group.join(',') + ';');
      }
    }
  } finally { source.close(); }
  save('seed.sql', sql.join('\n') + '\n');
  save('renew.sql', renewal.join('\n') + '\n');
}
