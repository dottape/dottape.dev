import { MAX_ARCHIVE_BYTES } from '../../docs/src/tape/archive.ts';
import { readPngFile, type Artwork, type Picture } from './artwork.ts';
import type { Codec, Sides, Track } from './portable.ts';
import type { Project, ProjectDesign, ProjectImage, ProjectTrack } from './project.ts';

type Snapshot = { project: Project; files: Map<string, File> };
export interface WorkspaceAdapter {
  capture(): Snapshot;
  load(project: Project, files: Map<string, File>): Promise<void>;
  dirty(): boolean;
  markSaved(): void;
}
export type Sources = WeakMap<Track, { file: File; id: string; sunoId?: string }>;
const panels = ['cover', 'back', 'spine', 'label-A', 'label-B'] as const;
// Image edits replace the byte array. Keep one immutable File per original PNG
// so changing its description or moving its page needs no new upload or copy.
const originals = new WeakMap<Picture['bytes'], File>();

export function captureProject(title: string, publisher: string, format: Project['format'], sides: Sides,
  sources: Sources, art?: Artwork): Snapshot {
  const files = new Map<string, File>();
  function captureSide(tracks: Track[], side: string) {
    return tracks.map((track, i) => {
      const file = side + (i + 1);
      const source = sources.get(track)!;
      files.set(file, source.file);
      const item: ProjectTrack = { title: track.title, file, seconds: track.frames / 48000 };
      if (source.sunoId !== undefined) item.sunoId = source.sunoId;
      return item;
    });
  }
  const project: Project = { title, publisher, format, sides: { A: captureSide(sides[0], 'a'), B: captureSide(sides[1], 'b') } };
  if (art) {
    const picture = ({ bytes, alt }: Picture, file: string) => {
      const source = originals.get(bytes) ?? new File([bytes], file + '.png', { type: 'image/png' });
      originals.set(bytes, source);
      files.set(file, source);
      return { file, alt };
    };
    const design: ProjectDesign = {};
    for (const role of panels) if (art[role]) design[role] = picture(art[role], role.toLowerCase());
    if (art.faceTypes) design.faceTypes = art.faceTypes;
    if (art.spindles) design.spindles = art.spindles;
    if (art.pages?.length) design.pages = art.pages.map(({ image, ...page }, i) =>
      image ? { ...page, image: picture(image, 'page-' + (i + 1)) } : page);
    project.design = design;
  }
  return { project, files };
}

// Stage all files before touching the current editor. A failed decode leaves the old draft usable.
export async function prepareProject(project: Project, files: Map<string, File>, sources: Sources, codec: Codec,
  decode: (file: File, remaining: number, codec: Codec) => Promise<Track>) {
  let total = 0, count = 0;
  const used = new Set<string>();
  function attachment(key: string) {
    if (used.has(key)) throw new Error('Ambiguous project attachment.');
    used.add(key);
    return files.get(key);
  }
  async function picture({ file, alt }: ProjectImage) {
    const image = attachment(file);
    if (!image) throw new Error('Missing artwork.');
    total += image.size;
    if (++count > 32 || total > 32 * 1024 ** 2) throw new RangeError('Artwork too large.');
    const bytes = await readPngFile(image);
    originals.set(bytes, image);
    return { bytes, alt };
  }
  const { design } = project;
  const art: Artwork = {};
  if (design) {
    if (design.pages && design.pages.length > 32) throw new RangeError('Too many pages.');
    for (const role of panels) if (design[role]) art[role] = await picture(design[role]);
    if (design.faceTypes) art.faceTypes = design.faceTypes;
    if (design.spindles) art.spindles = design.spindles;
    art.pages = [];
    for (const { image, ...page } of design.pages ?? []) {
      if (page.track && !project.sides[page.track.side]?.[page.track.index]) throw new Error('Missing linked track.');
      art.pages.push(image ? { ...page, image: await picture(image) } : page);
    }
  }
  const sides: Sides = [[], []];
  if (project.sides.A.length + project.sides.B.length > 254) throw new RangeError('Too many tracks.');
  for (const side of ['A', 'B'] as const) {
    for (const [index, item] of project.sides[side].entries()) {
      const file = attachment(item.file ?? side.toLowerCase() + (index + 1));
      if (!file || !file.size || file.size > MAX_ARCHIVE_BYTES) throw new Error('Missing or invalid recording.');
      const track = await decode(file, MAX_ARCHIVE_BYTES - total, codec);
      total += track.audio.byteLength;
      track.title = item.title;
      sources.set(track, { file, id: crypto.randomUUID(), sunoId: item.sunoId });
      sides[side === 'A' ? 0 : 1].push(track);
    }
  }
  return { sides, art };
}
