import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import test from 'node:test';
import { encodeFlac } from '../apps/studio/src/flac.ts';

test('Studio encodes a single stereo frame, including STREAMINFO and frame checksums', async () => {
  const data = await encodeFlac(Int16Array.of(32767, -32768), 58);
  assert.equal(Buffer.from(data).toString('hex'),
    '664c614380000022100010000000000000000bb802f00000000100000000000000000000000000000000' +
    'fff87a18000000a0007fff008000f3e1');
});

test('Studio compresses tonal PCM and enforces the exact remaining FLAC budget', async () => {
  const pcm = Int16Array.from({ length: 48000 * 2 }, (_, i) => 16000 * Math.sin(i * 0.02));
  const data = await encodeFlac(pcm, pcm.byteLength);
  assert.ok(data.length < pcm.byteLength * 0.8);
  assert.equal(new DataView(data.buffer).getUint32(22), 48000);
  await assert.rejects(encodeFlac(pcm, data.length - 1), RangeError);
  assert.deepEqual(await encodeFlac(pcm, data.length), data);
  for (const invalid of [new Int16Array(), Int16Array.of(1)]) {
    await assert.rejects(encodeFlac(invalid, 100), RangeError);
  }
});

const noDecoder = spawnSync('ffmpeg', ['-version']).error?.code === 'ENOENT';
test('FFmpeg recovers both channels across FLAC frame numbers and short final blocks', {
  skip: noDecoder && 'FFmpeg unavailable',
}, async () => {
  for (const frames of [1, 4096, 4096 * 129 + 7]) {
    const pcm = new Int16Array(frames * 2);
    for (let i = 0; i < frames; i++) {
      pcm[i * 2] = 32000 * Math.sin(i * 0.07);
      pcm[i * 2 + 1] = i % 2 ? 32767 : -32768; // force verbatim for the second channel
    }
    const input = await encodeFlac(pcm, pcm.byteLength + 1024);
    const decoded = execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', 'pipe:0', '-f', 's16le', 'pipe:1'],
      { input, maxBuffer: pcm.byteLength + 1024 });
    assert.ok(decoded.equals(Buffer.from(pcm.buffer)), 'Expected bit-exact 48 kHz stereo samples');
  }
});
