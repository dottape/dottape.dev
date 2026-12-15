// Import only artwork from the two cleared illustrated archives. Offline builds
// use these pinned copies so a public index view never triggers a tape download.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { readArchive } from '../../apps/docs/src/tape/archive.ts';
import { validateTape } from '../../apps/docs/src/tape/manifest.ts';
import { demos } from '../../apps/docs/registry/pins.mjs';

const root = new URL('../../apps/docs/portals/', import.meta.url);
const assets = {};
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const paths = process.argv.slice(2);
if (paths.length !== 2) throw Error('Provide both approved illustrated demo archives.');
for (const path of paths) {
  const bytes = readFileSync(path);
  const pin = demos.find(d => d.archive === sha(bytes) && d.profile === 'illustrated');
  if (!pin || assets[pin.edition]) throw Error('Unexpected public demo archive.');
  const entries = readArchive(bytes);
  const { manifest, editionDigest } = await validateTape(entries);
  if (editionDigest !== pin.edition) throw Error('Unexpected edition.');
  const { design } = manifest;
  const images = {};
  const faces = {};
  for (const [slot, id] of Object.entries({
    cover: design.cover, ...design.labels,
  })) {
    const file = design.images[id];
    const png = Buffer.from(entries.get(file.path));
    if (sha(png) !== file.sha256 || file.mediaType !== 'image/png') throw Error('Invalid PNG.');
    mkdirSync(new URL('public/art/', root), {recursive: true});
    writeFileSync(new URL('public/art/' + file.sha256 + '.png', root), png);
    images[slot] = { sha256: file.sha256, width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
    if (slot === 'A' || slot === 'B') faces[slot] = {
      type: design.faceTypes?.[slot] ?? 'label', spindles: design.spindles?.[slot],
    };
  }
  assets[pin.edition] = { archive: pin.archive, images, faces };
}
writeFileSync(new URL('artwork.json', root), JSON.stringify(assets, null, 2) + '\n');
