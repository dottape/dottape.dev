import { silence } from './silence.mjs';
import { canonical } from '../../apps/docs/src/tape/manifest.ts';
import { pack } from '../../apps/studio/src/archive.ts';
import { demoKey, digest, sha } from '../v02/model.mjs';

const json = value => Buffer.from(canonical(value));
const all = ['local-play', 'download', 'stream'];

const key = demoKey(), artist = demoKey();
export async function portable(lastUses = all, codec = 'flac') {
  const audio = Buffer.from(silence[codec], 'base64');
  const files = new Map();
  const editorial = {
    title: 'Quiet', terms: 'Internal text', publisherKey: key.publicKey, sideCapacitySeconds: 900,
    parties: [{ partyId: 'm', name: 'Mira', publicKey: artist.publicKey }],
    sides: ['A', 'B'].map(side => ({ side, tracks: [{
      recordingId: side.toLowerCase(), title: side, frames: 960, sampleRate: 48000, masterDigest: sha(Buffer.alloc(3840)),
      credits: ['singer', 'writer'].map(role => ({
        contributionId: side.toLowerCase() + '-' + role, partyId: 'm', workId: 'song', role,
        uses: side === 'B' && role === 'writer' ? lastUses : all,
      })),
    }] })),
    design: [],
  };
  const representation = {
    editionDigest: digest(editorial), codec,
    tracks: editorial.sides.map(({ tracks: [{ recordingId, frames, sampleRate }] }) => {
      files.set('audio/' + recordingId + '.' + codec, audio);
      return { recordingId, frames, sampleRate, audioDigest: sha(audio) };
    }),
  };
  files.set('manifest.json', json({ version: '0.2', profile: 'portable-alpha1', editorial, representation }));
  files.set('proofs.json', json({
    edition: key.sign('edition', editorial), representation: key.sign('representation', representation), authorship: [],
  }));
  return pack(files).bytes();
}
