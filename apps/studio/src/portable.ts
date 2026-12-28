import { illustratedDesign, type Artwork } from './artwork.ts';
import { canonical, checkDesign, hash, wavDuration } from '../../docs/src/tape/manifest.ts';
import { checkAudio, type Representation } from '../../docs/src/tape/portable.ts';
import { pack } from './archive.ts';

export type Codec = Representation['codec'];
export interface Track {
  title: string;
  frames: number;
  masterDigest: string;
  codec: Codec;
  audio: Uint8Array<ArrayBuffer>;
}
export type Sides = [Track[], Track[]];

const encoder = new TextEncoder();
const json = (object: unknown) => encoder.encode(canonical(object));
const base64 = (bytes: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(bytes)));

// Preserve sample bytes from canonical 48 kHz stereo WAV masters. Native float
// decoders can disagree by a quantization step even for lossless inputs.
export function directMaster(buffer: ArrayBuffer) {
  if (buffer.byteLength <= 44) return;
  const header = new DataView(buffer);
  if (header.getUint16(22, true) !== 2 || header.getUint32(24, true) !== 48000) return;
  try {
    wavDuration(new Uint8Array(buffer), 'master');
  } catch {
    return;
  }
  return new Int16Array(buffer, 44);
}

export function stereoMaster(audio: Pick<AudioBuffer, 'numberOfChannels' | 'length' | 'sampleRate' | 'getChannelData'>) {
  if (audio.sampleRate !== 48000 || ![1, 2].includes(audio.numberOfChannels) ||
      !Number.isSafeInteger(audio.length) || audio.length <= 0 || audio.length > 2700 * 48000) {
    throw new RangeError('Outside portable audio limits');
  }
  const left = audio.getChannelData(0);
  const right = audio.numberOfChannels === 1 ? left : audio.getChannelData(1);
  const pcm = new Int16Array(audio.length * 2);
  const sample = (value: number) => Math.min(32767, Math.max(-32768, Math.round(value * 32768)));
  for (let i = 0; i < audio.length; i++) {
    pcm[i * 2] = sample(left[i]);
    pcm[i * 2 + 1] = sample(right[i]);
  }
  return pcm;
}

export function remainingMs(side: Track[], capacityMs: number) {
  // At 48 kHz one millisecond is exactly 48 frames. Round only for display.
  return (capacityMs * 48 - side.reduce((n, track) => n + track.frames, 0)) / 48;
}

// A temporary integrity key belongs to one draft, never to a verified artist.
export function createStudioKey(): Promise<CryptoKeyPair> {
  return crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']) as Promise<CryptoKeyPair>;
}

export async function createPortableTape(input: {
  title: string; publisher: string; sideCapacityMs: number; sides: Sides; artwork?: Artwork;
  distribution?: { confirmed: true; key: CryptoKeyPair; stream?: boolean };
}): Promise<Blob> {
  const { title, publisher, sides, sideCapacityMs, distribution } = input;
  if (distribution !== undefined && distribution?.confirmed !== true) {
    throw new Error('Distribution requires explicit confirmation.');
  }
  const uses = ['local-play'];
  if (distribution) uses.push('download');
  if (distribution?.stream === true) uses.push('stream');
  const recordings = sides.flat();
  if (!title.trim() || !publisher.trim() || ![900000,1800000,2700000].includes(sideCapacityMs) ||
      sides.length !== 2 || recordings.length > 254 ||
      sides.some(side => !side.length || remainingMs(side, sideCapacityMs) < 0)) {
    throw new RangeError('Invalid portable edition');
  }
  const codec = sides[0][0].codec;
  if (codec !== 'opus' && codec !== 'flac') throw new Error('Unsupported codec');
  for (const track of recordings) {
    if (track.codec !== codec || !track.title.trim() || !Number.isSafeInteger(track.frames) ||
        track.frames < 1 || !/^[0-9a-f]{64}$/.test(track.masterDigest)) {
      throw new Error('Invalid portable track');
    }
    checkAudio(track.audio, codec, track.frames);
  }
  const audioPath = (id: string) => 'audio/' + id + '.' + codec;
  const key = distribution ? distribution.key : await createStudioKey();
  const publisherKey = base64(await crypto.subtle.exportKey('raw', key.publicKey));
  const files = new Map<string, Uint8Array<ArrayBuffer>>();
  const design = await illustratedDesign(files, input.artwork ?? {});
  if (files.size + recordings.length > 254) throw new RangeError('Too many media entries.');
  const editorial = {
    title, sideCapacitySeconds: sideCapacityMs / 1000, publisherKey,
    parties: [{ partyId: 'publisher', name: publisher, publicKey: publisherKey }],
    sides: sides.map((side, i) => ({
      side: i === 0 ? 'A' : 'B',
      tracks: side.map((track, j) => {
        const recordingId = (i === 0 ? 'a' : 'b') + (j + 1);
        files.set(audioPath(recordingId), track.audio);
        return {
          recordingId, title: track.title, frames: track.frames, sampleRate: 48000, masterDigest: track.masterDigest,
          credits: [{ contributionId: recordingId + '-publisher', partyId: 'publisher',
            role: 'publisher', workId: 'work-' + recordingId, uses }],
        };
      }),
    })),
    design: design ?? [],
    terms: distribution
      ? 'Publisher-declared uses only. Temporary integrity key. Credits and rights require independent review.'
      : 'Local Studio experiment. Temporary integrity key. Unverified credits. No distribution rights granted.',
  };
  if (design) {
    await checkDesign(files, design, editorial.sides.map(({ side, tracks }) => ({
      label: side, items: tracks.map(() => ({ kind: 'track' })),
    })));
  }
  const edition = await hash(json(editorial));
  const tracks = [];
  for (const { recordingId, frames, sampleRate } of editorial.sides.flatMap(side => side.tracks)) {
    const { hex: audioDigest } = await hash(files.get(audioPath(recordingId))!);
    tracks.push({ recordingId, frames, sampleRate, audioDigest });
  }
  const representation = { editionDigest: edition.hex, codec, tracks };
  async function sign(purpose: 'edition' | 'representation', digest: Uint8Array) {
    const prefix = encoder.encode('DotTape/' + purpose + '/v0.2\n');
    const message = new Uint8Array(prefix.length + digest.length);
    message.set(prefix);
    message.set(digest, prefix.length);
    return base64(await crypto.subtle.sign('Ed25519', key.privateKey, message));
  }
  const manifest = json({ version: '0.2', profile: design ? 'portable-alpha2' : 'portable-alpha1', editorial, representation });
  if (manifest.length > 1024 ** 2) throw new RangeError('Manifest exceeds 1 MiB.');
  files.set('manifest.json', manifest);
  files.set('proofs.json', json({
    edition: await sign('edition', edition.raw),
    representation: await sign('representation', (await hash(json(representation))).raw),
    authorship: [],
  }));
  return pack(files);
}
