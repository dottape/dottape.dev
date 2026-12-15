// RFC 9639 §§8.2, 9. Fixed blocks of independent 16-bit stereo at 48 kHz.
// A final block may contain as little as one sample per channel.
const block = 4096;
const crc16 = Uint16Array.from({ length: 256 }, (_, value) => {
  let crc = value << 8;
  for (let bit = 0; bit < 8; bit++) crc = (crc << 1) ^ (crc & 0x8000 ? 0x8005 : 0);
  return crc;
});

class Frame {
  // At most two verbatim subframes, plus header and checksums.
  bytes = new Uint8Array(block * 4 + 16);
  bits = 0;

  write(value: number, width: number) {
    while (width > 0) {
      const room = 8 - (this.bits & 7);
      const take = Math.min(room, width);
      width -= take;
      this.bytes[this.bits >>> 3] |= ((value >>> width) & ((1 << take) - 1)) << (room - take);
      this.bits += take;
    }
  }

  header(index: number, count: number) {
    this.write(0xfff8, 16); // sync and fixed blocking
    this.write(0x7a18, 16); // explicit 16-bit block size, 48 kHz, stereo, 16-bit
    // UTF-8 coded frame number. A C90 side has fewer than 32,000 blocks.
    if (index < 128) this.write(index, 8);
    else {
      if (index < 2048) this.write(0xc0 | (index >> 6), 8);
      else {
        this.write(0xe0 | (index >> 12), 8);
        this.write(0x80 | ((index >> 6) & 63), 8);
      }
      this.write(0x80 | (index & 63), 8);
    }
    this.write(count - 1, 16);
    let crc = 0;
    for (let i = 0; i < this.bits / 8; i++) {
      crc ^= this.bytes[i];
      for (let bit = 0; bit < 8; bit++) crc = (crc << 1) ^ (crc & 128 ? 7 : 0);
    }
    this.write(crc, 8);
  }

  channel(pcm: Int16Array, start: number, count: number, residual: Uint32Array) {
    // First-order fixed predictor. Fold signed differences to unsigned Rice codes.
    let sum = 0;
    for (let i = 1; i < count; i++) {
      const offset = start + i * 2;
      const diff = pcm[offset] - pcm[offset - 2];
      residual[i] = (diff << 1) ^ (diff >> 31);
      sum += residual[i];
    }
    if (sum === 0) {
      this.write(0, 8); // constant
      this.write(pcm[start], 16);
      return;
    }
    const k = Math.min(14, Math.floor(Math.log2(1 + sum / (count - 1))));
    // Bound the unary bits by the sum of residuals divided by 2^k.
    const predictedBits = 16 + 10 + (count - 1) * (1 + k) + (sum >>> k);
    if (predictedBits >= count * 16) {
      this.write(2, 8); // verbatim
      for (let i = 0; i < count; i++) this.write(pcm[start + i * 2], 16);
      return;
    }
    this.write(0x12, 8); // fixed, order 1
    this.write(pcm[start], 16);
    this.write(k, 10); // Rice method 0, partition order 0, four-bit parameter
    for (let i = 1; i < count; i++) {
      this.bits += residual[i] >>> k; // unary zeros in the fresh buffer
      this.write((1 << k) | residual[i] & ((1 << k) - 1), k + 1);
    }
  }

  finish() {
    const length = Math.ceil(this.bits / 8);
    let crc = 0;
    for (let i = 0; i < length; i++) {
      crc = (crc << 8) ^ crc16[((crc >>> 8) ^ this.bytes[i]) & 255];
    }
    this.bytes[length] = crc >>> 8;
    this.bytes[length + 1] = crc;
    return this.bytes.slice(0, length + 2);
  }
}

export async function encodeFlac(pcm: Int16Array, maxBytes: number): Promise<Uint8Array<ArrayBuffer>> {
  const count = pcm.length / 2;
  if (!Number.isInteger(count) || count < 1 || count > 2700 * 48000) {
    throw new RangeError('Expected interleaved stereo PCM within one side.');
  }
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 42) throw new RangeError('FLAC exceeds available space.');
  const header = new Uint8Array(42);
  header.set([0x66, 0x4c, 0x61, 0x43, 0x80, 0, 0, 34]); // fLaC, final STREAMINFO
  const view = new DataView(header.buffer);
  view.setUint16(8, block);
  view.setUint16(10, block);
  view.setUint32(18, (48000 << 12) | (1 << 9) | (15 << 4));
  view.setUint32(22, count);
  // Unknown frame byte sizes and optional MD5 stay zero. DotTape signs the source SHA-256.
  const chunks = [header];
  const residual = new Uint32Array(block);
  let length = header.length;
  for (let start = 0; start < count; start += block) {
    const index = start / block;
    if (index && index % 128 === 0) await new Promise(resolve => setTimeout(resolve, 0));
    const size = Math.min(block, count - start);
    const frame = new Frame();
    frame.header(index, size);
    frame.channel(pcm, start * 2, size, residual);
    frame.channel(pcm, start * 2 + 1, size, residual);
    const bytes = frame.finish();
    length += bytes.length;
    if (length > maxBytes) throw new RangeError('FLAC exceeds available space.');
    chunks.push(bytes);
  }
  const result = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}
