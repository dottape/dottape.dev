import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import test from 'node:test';
import { readArchive } from '../apps/docs/src/tape/archive.ts';
import { validateTape } from '../apps/docs/src/tape/manifest.ts';

// Public download model. Supply trusted expectations independently of both servers.
// A production client would verify registry signatures, freshness and authorization.
const tape = readFileSync('examples/harbour-lights-illustrated/harbour-lights-illustrated.tape');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const block = 64 * 1024;
const size = tape.length;
const digest = sha(tape);
const hashes = Array.from({ length: Math.ceil(size / block) },
  (_, i) => sha(tape.subarray(i * block, (i + 1) * block)));

async function replica(t, mode) {
  const starts = [];
  const server = createServer((request, response) => {
    const [, first, last] = /^bytes=(\d+)-(\d+)$/.exec(request.headers.range);
    const start = Number(first), end = Number(last);
    starts.push(start);
    if (mode === 'whole') return response.end(tape);
    const bytes = Buffer.from(tape.subarray(start, end + 1));
    if (mode === 'corrupt') bytes[0] ^= 1;
    const total = mode === 'wrong-size' ? size + 1 : size;
    response.writeHead(206, { 'Content-Range': `bytes ${start}-${end}/${total}`, 'Content-Length': bytes.length });
    if (mode === 'offline' && start === 2 * block) {
      // Close the server during the third block, after two verified responses.
      server.close();
      response.write(bytes.subarray(0, 1000), () => response.destroy());
      return;
    }
    response.end(bytes);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.closeAllConnections();
    if (server.listening) server.close();
  });
  return { url: 'http://127.0.0.1:' + server.address().port + '/example.tape', starts };
}

async function download(nodes) {
  const verified = [];
  for (const { url } of nodes) {
    while (verified.length < hashes.length) {
      const start = verified.length * block, end = Math.min(start + block, size) - 1;
      let response, bytes;
      try {
        response = await fetch(url, { headers: { Range: `bytes=${start}-${end}` },
          signal: AbortSignal.timeout(3000), redirect: 'error' });
        bytes = Buffer.from(await response.arrayBuffer());
      } catch {
        break;
      }
      if (response.status === 200) {
        if (bytes.length === size && sha(bytes) === digest) return bytes;
        break;
      }
      if (response.status !== 206 || response.headers.get('Content-Range') !== `bytes ${start}-${end}/${size}` ||
          bytes.length !== end - start + 1 || sha(bytes) !== hashes[verified.length]) break;
      verified.push(bytes);
    }
    if (verified.length === hashes.length) {
      const file = Buffer.concat(verified);
      if (file.length === size && sha(file) === digest) return file;
    }
  }
  throw new Error('No verified download');
}

for (const mode of ['range', 'whole']) {
  test('DT-07 · complete a real .tape after a mid-block outage with a ' + mode + ' response', async t => {
    const primary = await replica(t, 'offline'), backup = await replica(t, mode);
    const file = await download([primary, backup]);
    assert.deepEqual(primary.starts, [0, block, 2 * block]);
    assert.equal(backup.starts[0], 2 * block);
    assert.deepEqual(file, tape);
    assert.equal((await validateTape(readArchive(file))).manifest.profile, 'illustrated');
  });
}

for (const mode of ['wrong-size', 'corrupt', 'offline']) {
  test('DT-07 · never deliver an incomplete or inconsistent archive after failover to ' + mode, async t => {
    const primary = await replica(t, 'offline'), backup = await replica(t, mode);
    await assert.rejects(download([primary, backup]), /No verified download/);
    assert.deepEqual(backup.starts, [2 * block]);
  });
}
