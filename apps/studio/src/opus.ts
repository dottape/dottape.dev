// WebCodecs Opus registration §§2–5. Ask for raw packets and use the encoder's
// OpusHead for its actual pre-skip. Both the sample clock and granules are 48 kHz.
const config: AudioEncoderConfig = {
  codec: 'opus', numberOfChannels: 2, sampleRate: 48000, bitrate: 160000,
  opus: { format: 'opus', frameDuration: 20000 },
};
const frames = 960;
const text = new TextEncoder();

// RFC 3533 §6. Ogg's CRC is non-reflected with no initial or final XOR.
const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  let crc = value << 24;
  for (let bit = 0; bit < 8; bit++) crc = (crc << 1) ^ (crc < 0 ? 0x04c11db7 : 0);
  return crc;
});

function oggPage(serial: number, sequence: number, flags: number, granule: number, packets: Uint8Array[]) {
  const segments: number[] = [];
  let size = 0;
  for (const packet of packets) {
    size += packet.length;
    for (let n = packet.length; n >= 255; n -= 255) segments.push(255);
    segments.push(packet.length % 255);
  }
  if (segments.length > 255) throw new RangeError('Ogg page too large.');
  const bytes = new Uint8Array(27 + segments.length + size);
  const view = new DataView(bytes.buffer);
  bytes.set(text.encode('OggS'));
  bytes[5] = flags;
  view.setBigUint64(6, BigInt(granule), true);
  view.setUint32(14, serial, true);
  view.setUint32(18, sequence, true);
  bytes[26] = segments.length;
  bytes.set(segments, 27);
  let offset = 27 + segments.length;
  for (const packet of packets) {
    bytes.set(packet, offset);
    offset += packet.length;
  }
  let crc = 0;
  for (const byte of bytes) crc = (crc << 8) ^ crcTable[(crc >>> 24) ^ byte];
  view.setUint32(22, crc, true);
  return bytes;
}

export async function supportsOpus(): Promise<boolean> {
  try {
    if (!(await AudioEncoder.isConfigSupported(config)).supported) return false;
    // The configuration alone does not guarantee a usable identification header.
    await encodeOpus(new Int16Array(frames * 2));
    return true;
  } catch {
    return false;
  }
}

export async function encodeOpus(pcm: Int16Array): Promise<Uint8Array<ArrayBuffer>> {
  if (!pcm.length || pcm.length % 2) throw new RangeError('Expected interleaved stereo PCM.');
  const serial = crypto.getRandomValues(new Uint32Array(1))[0];
  const pages: Uint8Array<ArrayBuffer>[] = [];
  const packets: Uint8Array[] = [];
  let granule = 0;
  let end = 0;
  let failure: unknown;
  let resume: (() => void) | undefined;

  function output(chunk: EncodedAudioChunk, metadata?: EncodedAudioChunkMetadata) {
    if (!pages.length) {
      const description = metadata?.decoderConfig?.description;
      if (!description) throw new Error('Missing OpusHead.');
      const head = ArrayBuffer.isView(description)
        ? new Uint8Array(description.buffer, description.byteOffset, description.byteLength)
        : new Uint8Array(description);
      if (head.length !== 19 || new TextDecoder().decode(head.subarray(0, 8)) !== 'OpusHead' ||
          head[8] !== 1 || head[9] !== 2 || head[18] !== 0) throw new Error('Unsupported OpusHead.');
      end = pcm.length / 2 + head[10] + 256 * head[11];
      pages.push(oggPage(serial, 0, 2, 0, [head]));
      const tags = new Uint8Array(23);
      tags.set(text.encode('OpusTags'));
      tags[8] = 7;
      tags.set(text.encode('DotTape'), 12);
      pages.push(oggPage(serial, 1, 0, 0, [tags]));
    }
    // RFC 7845 §§4.2–4.4. Drop surplus flush packets and trim only the last packet.
    if (granule >= end) return;
    if (chunk.duration != null && chunk.duration !== 20000) throw new Error('Unexpected Opus duration.');
    const packet = new Uint8Array(chunk.byteLength);
    chunk.copyTo(packet);
    packets.push(packet);
    granule += frames;
    const final = granule >= end;
    if (final || packets.length === 25) {
      pages.push(oggPage(serial, pages.length, final ? 4 : 0, Math.min(end, granule), packets));
      packets.length = 0;
    }
  }

  const encoder = new AudioEncoder({
    output(chunk, metadata) {
      try { if (!failure) output(chunk, metadata); }
      catch (error) { failure = error; }
    },
    error(error) { failure = error; resume?.(); },
  });
  encoder.ondequeue = () => resume?.();
  try {
    encoder.configure(config);
    // Feed one extra 20 ms of silence for encoder lookahead, including on exact boundaries.
    for (let start = 0; start < pcm.length / 2 + frames; start += frames) {
      while (!failure && encoder.encodeQueueSize >= 16) await new Promise<void>(resolve => { resume = resolve; });
      if (failure) throw failure;
      const data = new Int16Array(frames * 2);
      data.set(pcm.subarray(start * 2, (start + frames) * 2));
      const audio = new AudioData({
        data, format: 's16', sampleRate: 48000, numberOfChannels: 2,
        numberOfFrames: frames, timestamp: start / frames * 20000,
      });
      try { encoder.encode(audio); } finally { audio.close(); }
    }
    await encoder.flush();
    if (failure) throw failure;
    if (!end || granule < end) throw new Error('Incomplete Opus stream.');
    const result = new Uint8Array(pages.reduce((n, page) => n + page.length, 0));
    let offset = 0;
    for (const page of pages) {
      result.set(page, offset);
      offset += page.length;
    }
    return result;
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
}
