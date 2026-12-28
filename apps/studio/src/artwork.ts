import { checkPng, hash, type BookletPage, type Design } from '../../docs/src/tape/manifest.ts';

export type Picture = { bytes: Uint8Array<ArrayBuffer>; alt: string };
export type Artwork = {
  cover?: Picture;
  back?: Picture;
  spine?: Picture;
  'label-A'?: Picture;
  'label-B'?: Picture;
  faceTypes?: Design['faceTypes'];
  spindles?: Design['spindles'];
  pages?: (Omit<BookletPage, 'image'> & { image?: Picture })[];
};

type Files = Map<string, Uint8Array<ArrayBuffer>>;

export async function readPngFile(file: File) {
  if (file.size > 8 * 1024 ** 2) throw new RangeError('Image too large.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  checkPng(bytes, file.name);
  const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  bitmap.close();
  return bytes;
}

export async function illustratedDesign(files: Files, art: Artwork): Promise<Design | undefined> {
  const { cover, back, spine, pages, faceTypes, spindles } = art;
  if (!cover && !back && !spine && !art['label-A'] && !art['label-B'] && !pages?.length && !faceTypes && !spindles) return;
  if (!cover) throw new Error('An illustrated edition needs a cover.');
  if (Boolean(art['label-A']) !== Boolean(art['label-B'])) throw new Error('Both labels are required.');
  if (pages && pages.length > 32) throw new RangeError('At most 32 pages.');

  let total = 0;
  const images: Design['images'] = {};
  async function add(id: string, { bytes, alt }: Picture) {
    total += bytes.length;
    if (bytes.length > 8 * 1024 ** 2 || total > 32 * 1024 ** 2) throw new RangeError('Artwork too large.');
    const path = 'artwork/' + id + '.png';
    const { hex: sha256 } = await hash(bytes);
    files.set(path, bytes);
    images[id] = { path, sha256, alt, mediaType: 'image/png', byteLength: bytes.length };
    return id;
  }

  const design: Design = { images, cover: await add('cover', cover) };
  if (back) design.back = await add('back', back);
  if (spine) design.spine = await add('spine', spine);
  if (art['label-A'] && art['label-B']) {
    design.labels = { A: await add('label-A', art['label-A']), B: await add('label-B', art['label-B']) };
  }
  if (faceTypes) design.faceTypes = faceTypes;
  if (spindles) design.spindles = spindles;
  if (pages?.length) {
    design.pages = [];
    for (const [index, { image, ...page }] of pages.entries()) {
      design.pages.push(image ? { ...page, image: await add('page-' + (index + 1), image) } : page);
    }
  }
  return design;
}
