import assert from 'node:assert/strict';
import test from 'node:test';
import { encodeOpus, supportsOpus } from '../apps/studio/src/opus.ts';

// Exercise container boundaries in Node, without requiring the browser's real Opus codec.
test('Studio uses encoder-provided lookahead, correct lacing, CRC and sample-exact end trim', async () => {
  const lookahead = 240;
  const header = Uint8Array.of(...Buffer.from('OpusHead'), 1, 2, lookahead, 0, 128, 187, 0, 0, 0, 0, 0);
  const supplied = [];
  class AudioData {
    constructor({ data }) { this.data = data; }
    close() {}
  }
  class AudioEncoder {
    static async isConfigSupported() { return { supported: true }; }
    constructor({ output }) { this.output = output; }
    configure(config) { assert.equal(config.bitrate, 160000); }
    encode(audio) {
      supplied.push(audio.data);
      this.output({ byteLength: 255, duration: 20000, copyTo: bytes => bytes.fill(1) },
        { decoderConfig: { description: header } });
    }
    async flush() {}
    close() {}
  }
  const original = { AudioEncoder: globalThis.AudioEncoder, AudioData: globalThis.AudioData };
  Object.assign(globalThis, { AudioData, AudioEncoder });
  try {
    assert.equal(await supportsOpus(), true);
    supplied.length = 0;
    const pcm = new Int16Array(2 * (25 * 960 - lookahead + 1)).fill(1234);
    const bytes = Buffer.from(await encodeOpus(pcm));
    assert.equal(supplied.length, 26);
    assert.equal(supplied[24].at(-1), 0);
    const pages = [];
    for (let offset = 0; offset < bytes.length;) {
      const start = offset + 27 + bytes[offset + 26];
      const lacing = bytes.subarray(offset + 27, start);
      const end = start + lacing.reduce((a, b) => a + b, 0);
      const page = bytes.subarray(offset, end);
      assert.equal(page.toString('ascii', 0, 4), 'OggS');
      assert.equal(page.readUInt32LE(18), pages.length);
      const expected = page.readUInt32LE(22);
      page.writeUInt32LE(0, 22);
      let crc = 0;
      for (const byte of page) {
        crc ^= byte << 24;
        for (let bit = 0; bit < 8; bit++) crc = (crc << 1) ^ ((crc & 0x80000000) ? 0x04c11db7 : 0);
      }
      assert.equal(crc >>> 0, expected);
      pages.push([page[5], page.readBigUInt64LE(6), lacing.length]);
      offset = end;
    }
    assert.deepEqual(pages, [[2, 0n, 1], [0, 0n, 1], [0, 24000n, 50], [4, 24001n, 2]]);
    header[0] = 0;
    assert.equal(await supportsOpus(), false);
  } finally {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
});

test('Studio rejects partial stereo frames and empty audio', async () => {
  for (const length of [0, 3]) await assert.rejects(encodeOpus(new Int16Array(length)), RangeError);
});
