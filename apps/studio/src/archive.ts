import { illustratedDesign, type Artwork } from './artwork.ts';
import { crc32, MAX_ARCHIVE_BYTES } from '../../docs/src/tape/archive.ts';
import { type Manifest, validateTape, hash } from '../../docs/src/tape/manifest.ts';

export type Recording = { title: string; wav: Uint8Array<ArrayBuffer>; durationMs: number };
const encoder = new TextEncoder();

export function encodeWav(audio: Pick<AudioBuffer, 'sampleRate' | 'numberOfChannels' | 'length' | 'getChannelData'>) {
  const { sampleRate, numberOfChannels: channels, length } = audio;
  const frameSize = channels * 2;
  const size = 44 + length * frameSize;
  if (![1, 2].includes(channels) || !Number.isInteger(sampleRate) || sampleRate < 8000 || sampleRate > 48000 ||
      !Number.isSafeInteger(length) || Math.round(1000 * length / sampleRate) < 1 || size > MAX_ARCHIVE_BYTES) {
    throw new RangeError('Recording outside the v0.1 PCM limits.');
  }
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  bytes.set(encoder.encode('RIFF'));
  view.setUint32(4, size - 8, true);
  bytes.set(encoder.encode('WAVEfmt '), 8);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * frameSize, true);
  view.setUint16(32, frameSize, true);
  view.setUint16(34, 16, true);
  bytes.set(encoder.encode('data'), 36);
  view.setUint32(40, size - 44, true);
  for (let channel = 0; channel < channels; channel++) {
    const samples = audio.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      const sample = Math.round(samples[i] * 32768);
      view.setInt16(44 + i * frameSize + 2 * channel, Math.min(32767, Math.max(-32768, sample)), true);
    }
  }
  return bytes;
}

// ZIP32 STORE. Keep the recordings as separate Blob parts to avoid a second full-size JS buffer.
export function pack(files: Map<string, Uint8Array<ArrayBuffer>>) {
  if (files.size > 256) throw new RangeError('At most 256 archive entries.');
  const parts: BlobPart[] = [];
  const directory: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0;
  let directorySize = 0;
  for (const [path, bytes] of files) {
    const name = encoder.encode(path);
    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 10, true);
    header.setUint16(12, 33, true); // 1980-01-01
    header.setUint32(14, crc32(bytes), true);
    header.setUint32(18, bytes.length, true);
    header.setUint32(22, bytes.length, true);
    header.setUint16(26, name.length, true);
    parts.push(header, name, bytes);

    const record = new Uint8Array(46 + name.length);
    const view = new DataView(record.buffer);
    view.setUint32(0, 0x02014b50, true);
    view.setUint16(4, 10, true);
    record.set(new Uint8Array(header.buffer, 4), 6);
    view.setUint32(42, offset, true);
    record.set(name, 46);
    directory.push(record);
    directorySize += record.length;
    offset += header.byteLength + name.length + bytes.length;
  }
  if (offset + directorySize + 22 > MAX_ARCHIVE_BYTES) throw new RangeError('Archive exceeds 256 MiB.');
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.size, true);
  end.setUint16(10, files.size, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...directory, end], { type: 'application/octet-stream' });
}

export async function createTape(input: {
  title: string;
  publisher: string;
  sideCapacityMs: number;
  sides: [Recording[], Recording[]];
  artwork?: Artwork;
}): Promise<Blob> {
  const { title, publisher, sideCapacityMs, sides } = input;
  const tracks = sides.flat();
  if (tracks.length > 255) throw new RangeError('At most 255 recordings.');
  if (tracks.reduce((sum, track) => sum + track.wav.length, 0) >= MAX_ARCHIVE_BYTES) {
    throw new RangeError('Archive exceeds 256 MiB.');
  }
  const manifest: Manifest = {
    version: '0.1', profile: 'self-contained', editionId: crypto.randomUUID(),
    title, publisher, sideCapacityMs, sides: [], assets: {},
  };
  const files = new Map<string, Uint8Array<ArrayBuffer>>();
  const design = await illustratedDesign(files, input.artwork ?? {});
  if (design) {
    manifest.profile = 'illustrated';
    manifest.design = design;
  }
  for (const [index, recordings] of sides.entries()) {
    const label = index === 0 ? 'A' : 'B';
    const side: Manifest['sides'][number] = { label, items: [] };
    manifest.sides.push(side);
    for (const [position, { title, durationMs, wav }] of recordings.entries()) {
      const asset = label + (position + 1);
      const path = `audio/${asset}.wav`;
      const { hex: sha256 } = await hash(wav);
      manifest.assets[asset] = { path, sha256, mediaType: 'audio/wav', byteLength: wav.length };
      side.items.push({ kind: 'track', asset, title, durationMs });
      files.set(path, wav);
    }
  }
  files.set('manifest.json', encoder.encode(JSON.stringify(manifest)));
  await validateTape(files);
  return pack(files);
}
