import { z } from 'zod';

// Private, editable working state. Never accept account IDs, publication grants,
// remote file locations or permissions in a plan, even when supplied by a tool.
export const assetKey = z.string().regex(/^[a-z][a-z0-9-]{0,31}$/);
const name = z.string().max(120);
const track = z.strictObject({
  title: name,
  seconds: z.number().positive().max(2700).optional(),
  sunoId: z.uuid().optional(),
  file: assetKey.optional(),
});
const image = z.strictObject({ file: assetKey, alt: z.string().max(1024) });
const face = z.enum(['full','label']);
const hole = z.strictObject({ leftX: z.number(), rightX: z.number(), y: z.number(), radius: z.number() });
const page = z.strictObject({
  kind: z.enum(['notes','lyrics','credits','thanks','artwork']),
  title: z.string().max(160), text: z.string().max(16000),
  track: z.strictObject({ side: z.enum(['A','B']), index: z.int().min(0).max(253) }).optional(),
  image: image.optional(),
});
const design = z.strictObject({
  cover: image.optional(), back: image.optional(), spine: image.optional(),
  'label-A': image.optional(), 'label-B': image.optional(),
  faceTypes: z.strictObject({ A: face, B: face }).optional(),
  spindles: z.strictObject({ A: hole.optional(), B: hole.optional() }).optional(),
  pages: z.array(page).max(32).optional(),
});
export const projectSchema = z.strictObject({
  title: name, publisher: name, format: z.enum(['C30','C60','C90']),
  sides: z.strictObject({ A: z.array(track).max(254), B: z.array(track).max(254) }),
  design: design.optional(),
});
export type Project = z.infer<typeof projectSchema>;
export type ProjectTrack = z.infer<typeof track>;
export type ProjectDesign = z.infer<typeof design>;
export type ProjectImage = z.infer<typeof image>;

export function assetKeys(project: Project) {
  const keys = [...project.sides.A, ...project.sides.B].map(t => t.file);
  const art = project.design;
  if (art) {
    for (const role of ['cover','back','spine','label-A','label-B'] as const) keys.push(art[role]?.file);
    for (const page of art.pages ?? []) keys.push(page.image?.file);
  }
  return keys.filter((key): key is string => key !== undefined);
}

export function timing(project: Project) {
  const capacity = Number(project.format.slice(1)) * 30;
  return (['A','B'] as const).map(side => {
    const tracks = project.sides[side];
    const frames = tracks.reduce((n, t) => n + Math.round((t.seconds ?? 0) * 48000), 0);
    return { side, count: tracks.length, unknown: tracks.filter(t => t.seconds === undefined).length,
      knownSeconds: frames / 48000, remainingSeconds: (capacity * 48000 - frames) / 48000 };
  });
}

// Incomplete and over-long local drafts are editable. A proposed sequence from
// an assistant must already fit, subject to checking the decoded originals.
export function checkProject(project: Project, proposal = false) {
  const keys = assetKeys(project);
  if (project.sides.A.length + project.sides.B.length > 254 || keys.length !== new Set(keys).size ||
      keys.length > 286 || JSON.stringify(project).length > 160000 ||
      project.design?.pages?.some(p => p.track && !project.sides[p.track.side][p.track.index])) {
    throw new RangeError('Invalid project size, attachment or track link.');
  }
  if (proposal && (keys.length || !project.title.trim() ||
      timing(project).some(s => !s.count || s.remainingSeconds < 0) ||
      [...project.sides.A,...project.sides.B].some(t => !t.title.trim()))) {
    throw new Error('Plan two nonempty sides within capacity. Supply titles and omit all file references.');
  }
  return project;
}

export const proposalSchema = projectSchema.extend({
  sides: z.strictObject({ A: z.array(track.omit({ file: true })).min(1).max(254),
    B: z.array(track.omit({ file: true })).min(1).max(254) }),
  design: z.strictObject({ pages: z.array(page.omit({ image: true })).max(32) }).optional(),
});
