import { createHash } from 'node:crypto';
import { readArchive } from '../../apps/docs/src/tape/archive.ts';
import { readJson, validateTape } from '../../apps/docs/src/tape/manifest.ts';
import { validatePortable } from '../../apps/docs/src/tape/portable.ts';

// Only for independently cleared public archives. Neither a valid signature nor
// a manifest permission is evidence of clearance, identity or node authorization.
export async function readPublicTape(bytes) {
  const entries = readArchive(bytes);
  const archiveDigest = createHash('sha256').update(bytes).digest('hex');
  const version = readJson(entries, 'manifest.json')?.version;
  const archive = { archiveDigest, bytes: bytes.byteLength, version };
  if (version === '0.1') {
    const { manifest, editionDigest } = await validateTape(entries);
    const credits = manifest.credits ?? [];
    // A v0.1 scope is free text. Preserve the credit at its source, never
    // guess track membership or treat a credit ID as a federated identity.
    return {
      ...archive, editionDigest, representationDigest: null, codec: 'wav', title: manifest.title,
      parties: credits.map(({ id, publicKey }) => ({ partyId: id, name: null, publicKey: publicKey ?? null })),
      editionCredits: credits.map(({ id, role }) => ({ partyId: id, role, workId: null })),
      tracks: manifest.sides.flatMap(({ label, items }) => items.flatMap((item, index) =>
        item.kind === 'silence' ? [] : [{
          side: label, position: index + 1, recordingId: item.asset, title: item.title, credits: [],
        }])),
      stream: false,
    };
  }
  if (version !== '0.2') throw new Error('Unsupported tape version.');

  const { editorial, representation, editionDigest, representationDigest, localPlay } = await validatePortable(entries);
  let stream = localPlay;
  const tracks = editorial.sides.flatMap(({ side, tracks }) => tracks.map((track, index) => ({
    side, position: index + 1, recordingId: track.recordingId, title: track.title,
    credits: track.credits.map(({ partyId, role, workId, uses }) => {
      if (!uses.includes('download')) throw new Error('Every contribution must permit download.');
      if (!uses.includes('stream')) stream = false;
      return { partyId, role, workId };
    }),
  })));
  return {
    ...archive, editionDigest, representationDigest, codec: representation.codec, title: editorial.title,
    parties: editorial.parties.map(({ partyId, name, publicKey }) => ({ partyId, name, publicKey })),
    editionCredits: [], tracks, stream,
  };
}
