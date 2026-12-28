import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { captureProject, prepareProject } from '../apps/studio/src/adapter.ts';

const master = new File(['source'], 'private-name.wav');
const sunoId = '12345678-9abc-4def-b012-3456789abcde';
const draft = () => ({
  title: 'After dark', publisher: 'Mira', format: 'C30',
  sides: { A: [{ title: 'First', seconds: 15, sunoId }, { title: 'Second', file: 'master' }], B: [] },
});
const decode = async (file, remaining, codec) => ({ codec, frames: 48001, audio: new Uint8Array(await file.arrayBuffer()) });

test('Studio captures incomplete drafts and matches project metadata to the original files after reordering', async () => {
  const sources = new WeakMap();
  const other = new File(['second'], 'second.wav');
  const files = new Map([['a1', master], ['master', other]]);
  const { sides } = await prepareProject(draft(), files, sources, 'flac', decode);
  assert.deepEqual(sides[0].map(t => t.title), ['First', 'Second']);
  sides[1].push(sides[0].shift());
  const saved = captureProject('', '', 'C60', sides, sources);
  assert.deepEqual(saved.project, {
    title: '', publisher: '', format: 'C60',
    sides: { A: [{ title: 'Second', file: 'a1', seconds: 48001 / 48000 }],
      B: [{ title: 'First', file: 'b1', seconds: 48001 / 48000, sunoId }] },
  });
  assert.equal(saved.files.get('a1'), other);
  assert.equal(saved.files.get('b1'), master);
  assert.deepEqual(captureProject('', '', 'C30', [[], []], sources).project.sides, { A: [], B: [] });
});

test('Studio restores PNGs, full faces, ordered pages and precise track links without retaining permissions', async t => {
  const bytes = readFileSync(new URL('../examples/tidal-hours/art/cover.png', import.meta.url));
  const cover = { bytes, alt: 'Cover' };
  const page = { kind: 'lyrics', title: 'Line', text: 'a\nb', image: cover, track: { side: 'A', index: 0 } };
  const art = {
    cover, spine: cover, back: cover, 'label-A': cover, 'label-B': cover,
    pages: [page, { kind: 'credits', title: '', text: '' }], faceTypes: { A: 'full', B: 'label' },
    spindles: { A: { leftX: 50, rightX: 100, y: 30, radius: 5 } },
  };
  const track = { title: 'Song', frames: 48001, rights: true, stream: true };
  const sources = new WeakMap([[track, { file: master, id: 'editor-only', privateKey: 'do not persist' }]]);
  const { project, files } = captureProject('One', 'Mira', 'C30', [[track], []], sources, art);
  assert.deepEqual(project.sides.A, [{ title: 'Song', file: 'a1', seconds: 48001 / 48000 }]);
  assert.equal(files.size, 7);
  assert.equal(files.get('page-1').type, 'image/png');
  let closed = 0;
  globalThis.createImageBitmap = async () => ({ close: () => { closed++; } });
  t.after(() => { delete globalThis.createImageBitmap; });
  const result = await prepareProject(project, files, sources, 'opus', decode);
  assert.equal(closed, 6);
  const reopened = captureProject('One', 'Mira', 'C30', result.sides, sources, result.art);
  assert.deepEqual(reopened.project, project);
  for (const [key, file] of files) assert.equal(reopened.files.get(key), file);
  assert.deepEqual(result.art.cover.bytes, new Uint8Array(bytes));
});

test('Studio rejects missing, corrupt and dangling project assets before replacing the draft', async () => {
  const files = new Map([['a1', master]]);
  const prepare = project => prepareProject(project, files, new WeakMap(), 'opus', decode);
  await assert.rejects(prepare(draft()), /Missing or invalid recording/);
  const collision = draft();
  collision.sides.A[1].file = 'a1';
  await assert.rejects(prepare(collision), /Ambiguous project attachment/);
  const design = { pages: [{ track: { side: 'B', index: 1 } }] };
  await assert.rejects(prepare({ ...draft(), design }), /Missing linked track/);
  const project = { ...draft(), design: { cover: { file: 'cover', alt: 'Cover' } } };
  await assert.rejects(prepare(project), /Missing artwork/);
  files.set('cover', new File(['bad'], 'cover.png'));
  await assert.rejects(prepare(project), /PNG/);
});
