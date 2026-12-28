import { toolEvents } from '../../shared/tool-events';
import { setupBooklet } from './booklet';
import { encodeFlac } from './flac';
import { MAX_ARCHIVE_BYTES } from '../../docs/src/tape/archive';
import { hash } from '../../docs/src/tape/manifest';
import { createPortableTape, createStudioKey, directMaster, stereoMaster, remainingMs, type Codec, type Track, type Sides } from './portable';
import { encodeOpus, supportsOpus } from './opus';
import { copy, type Language } from './copy';
import { isLaunchDay, launchEndsAt, productHuntUrl } from '../../shared/product-hunt';
import { captureProject, prepareProject, type Sources, type WorkspaceAdapter } from './adapter';
import { setupWorkspace } from './workspace';

const t = copy(document.documentElement.lang as Language);
const editor = document.querySelector<HTMLFieldSetElement>('#editor')!;
const title = document.querySelector<HTMLInputElement>('#title')!;
const artist = document.querySelector<HTMLInputElement>('#publisher')!;
const lengthSelect = document.querySelector<HTMLSelectElement>('#length')!;
const quality = document.querySelector<HTMLSelectElement>('#quality')!;
const distribution = document.querySelector<HTMLSelectElement>('#distribution')!;
const rights = document.querySelector<HTMLInputElement>('#rights')!;
const stream = document.querySelector<HTMLInputElement>('#stream')!;
let distributionKey: CryptoKeyPair | undefined;
const save = document.querySelector<HTMLButtonElement>('#save')!;
const listen = document.querySelector<HTMLElement>('#listen')!;
const status = document.querySelector('#status')!;
const errors = document.querySelector('#errors')!;
const panels = Array.from(document.querySelectorAll<HTMLElement>('.side'));
const sides: Sides = [[], []];
const labels = ['A', 'B'];
const sources: Sources = new WeakMap();
let changed = false;
const booklet = setupBooklet(t, editor, title, artist, update);
function trackLinks() {
  return sides.flatMap((tracks, i) => tracks.map((track, index) => ({
    id: sources.get(track)!.id, title: track.title, side: i === 0 ? 'A' as const : 'B' as const, index,
  })));
}
let codec: Codec = 'opus';
const bytes = () => sides.flat().reduce((sum, track) => sum + track.audio.byteLength, booklet.bytes());
const capacity = () => Number(lengthSelect.value);
let stopPreview = () => {};

function clock(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
}

function preventLoss(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = true;
}

function update() {
  changed = true;
  resetPermissions();
}

function resetPermissions() {
  // Content edits and mode changes invalidate every declaration for the prior edition.
  rights.checked = false;
  stream.checked = false;
  distributionKey = undefined;
  refresh();
}

function refresh() {
  listen.hidden = true;
  const publishing = distribution.value === 'download';
  document.querySelector<HTMLElement>('#permissions')!.hidden = !publishing;
  document.querySelector('#distribution-hint')!.textContent = publishing ? t.distributionHint : t.privateHint;
  rights.disabled = !publishing;
  stream.disabled = !publishing || !rights.checked;
  const tracks = sides.flat();
  const design = booklet.read();
  if (changed && (tracks.length || design.active || title.value || artist.value)) window.addEventListener('beforeunload', preventLoss);
  else window.removeEventListener('beforeunload', preventLoss);
  const profile = design.active ? 'portable-alpha2' : 'portable-alpha1';
  document.querySelector('#output-mode')!.textContent = (codec === 'opus' ? 'Opus' : 'FLAC') + ' v0.2 · ' + profile;
  document.querySelector('#tape-title')!.textContent = title.value.trim() || t.untitled;
  document.querySelector('#tape-artist')!.textContent = artist.value.trim() || t.name;
  document.querySelector('#format')!.textContent = 'C' + capacity() / 30000;
  document.querySelector('#size')!.textContent = (bytes() / 1048576).toFixed(1) + ' / 256 MiB';
  panels.forEach((panel, i) => {
    const remaining = remainingMs(sides[i], capacity());
    const bar = panel.querySelector('progress')!;
    document.getElementById('time-' + labels[i])!.textContent = clock(capacity() - remaining);
    bar.max = capacity();
    bar.value = capacity() - remaining;
    panel.classList.toggle('over', remaining < 0);
    panel.querySelector('.clock')!.textContent = clock(Math.abs(remaining)) + ' ' + (remaining < 0 ? t.over : t.left);
  });
  const problem = sides.some(side => remainingMs(side, capacity()) < 0) ? t.time
    : sides.some(side => !side.length) ? t.need
    : !title.value.trim() || !artist.value.trim() || tracks.some(track => !track.title.trim()) ? t.titles
    : tracks.length + design.count > 254 || bytes() >= MAX_ARCHIVE_BYTES ? t.limit
    : design.problem || (publishing && !rights.checked ? t.needRights : '');
  status.textContent = problem || t.ready;
  save.disabled = Boolean(problem);
}

function preview(track: Track, button: HTMLButtonElement) {
  const wasPlaying = button.getAttribute('aria-pressed') === 'true';
  stopPreview();
  if (wasPlaying) return;
  const url = URL.createObjectURL(new Blob([track.audio], { type: track.codec === 'opus' ? 'audio/ogg' : 'audio/flac' }));
  const audio = new Audio(url);
  button.setAttribute('aria-pressed', 'true');
  button.textContent = '■';
  button.title = t.stop;
  const stop = () => {
    if (stopPreview !== stop) return;
    audio.pause();
    URL.revokeObjectURL(url);
    button.setAttribute('aria-pressed', 'false');
    button.textContent = '▶';
    button.title = t.listen;
    stopPreview = () => {};
  };
  stopPreview = stop;
  audio.onended = stop;
  audio.play().catch(() => { stop(); errors.textContent = t.error; });
}

function render(sameEdition = false) {
  stopPreview();
  booklet.setLinks(trackLinks());
  panels.forEach((panel, i) => {
    const list = panel.querySelector('ol')!;
    list.replaceChildren();
    sides[i].forEach((track, j) => {
      const row = document.createElement('li');
      const id = labels[i] + (j + 1);
      const input = document.createElement('input');
      input.value = track.title;
      input.maxLength = 120;
      input.required = true;
      input.setAttribute('aria-label', t.track + ' ' + id);
      input.addEventListener('input', () => { track.title = input.value.trim(); booklet.setLinks(trackLinks()); update(); });
      const timing = document.createElement('span');
      timing.textContent = clock(track.frames / 48);
      row.append(input, timing);
      const actions = document.createElement('div');
      row.append(actions);
      function action(symbol: string, label: string, callback: (button: HTMLButtonElement) => void, disabled = false) {
        const button = document.createElement('button');
        button.type = 'button';
        button.disabled = disabled;
        button.textContent = symbol;
        button.title = label;
        button.setAttribute('aria-label', label + ' · ' + id);
        button.addEventListener('click', () => callback(button));
        actions.append(button);
      }
      function move(to: number, position: number) {
        sides[i].splice(j, 1);
        if (to >= 0) sides[to].splice(position, 0, track);
        errors.textContent = '';
        render();
        const target = panels[to < 0 ? i : to];
        (target.querySelectorAll<HTMLInputElement>('li input')[position] ?? target.querySelector<HTMLButtonElement>('button.add')!).focus();
      }
      action('▶', t.listen, button => preview(track, button));
      action('↑', t.up, () => move(i, j - 1), j === 0);
      action('↓', t.down, () => move(i, j + 1), j === sides[i].length - 1);
      const other = 1 - i;
      action('→ ' + labels[other], t.move + ' ' + labels[other], () => move(other, sides[other].length));
      action('×', t.remove, () => move(-1, j));
      list.append(row);
    });
  });
  if (sameEdition) refresh();
  else update();
}

async function decode(file: File, remaining: number, codec: Codec): Promise<Track> {
  if (!file.size) throw new Error();
  const buffer = await file.arrayBuffer();
  const pcm = directMaster(buffer) ?? stereoMaster(await new OfflineAudioContext(2, 1, 48000).decodeAudioData(buffer));
  const { hex: masterDigest } = await hash(new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength));
  const audio = codec === 'opus' ? await encodeOpus(pcm) : await encodeFlac(pcm, remaining);
  if (audio.length > remaining) throw new RangeError();
  const title = file.name.replace(/\.[^.]+$/, '').trim().slice(0, 120);
  return { title, frames: pcm.length / 2, audio, codec, masterDigest };
}

// Re-encode the original files and replace both sides only after every track fits.
quality.onchange = async () => {
  const requested = quality.value === 'flac' ? 'flac' : 'opus';
  if (requested === codec) return;
  editor.disabled = true;
  errors.textContent = '';
  stopPreview();
  let sameEdition = true;
  try {
    const next: Sides = [[], []];
    let remaining = MAX_ARCHIVE_BYTES - booklet.bytes();
    for (const [i, side] of sides.entries()) {
      for (const original of side) {
        const source = sources.get(original)!;
        status.textContent = t.working + ' ' + source.file.name;
        const track = await decode(source.file, remaining, requested);
        if (track.masterDigest !== original.masterDigest || track.frames !== original.frames) sameEdition = false;
        track.title = original.title;
        sources.set(track, source);
        next[i].push(track);
        remaining -= track.audio.byteLength;
      }
    }
    sides[0] = next[0];
    sides[1] = next[1];
    codec = requested;
  } catch (error) {
    quality.value = codec;
    errors.textContent = error instanceof RangeError ? t.limit : t.error;
  } finally {
    editor.disabled = false;
    render(sameEdition);
  }
};

async function add(files: File[], index: number) {
  if (editor.disabled || !files.length) return;
  editor.disabled = true;
  errors.textContent = '';
  stopPreview();
  const failures = [];
  window.addEventListener('beforeunload', preventLoss);
  for (const [number, file] of files.entries()) {
    if (file.size > MAX_ARCHIVE_BYTES) { failures.push(file.name + ' — ' + t.inputLimit); continue; }
    if (sides.flat().length >= 254) { failures.push(t.limit); break; }
    status.textContent = t.working + ' ' + (number + 1) + '/' + files.length + ' · ' + file.name;
    panels[index].querySelector('.clock')!.textContent = t.working + ' ' + (number + 1) + '/' + files.length;
    try {
      const track = await decode(file, MAX_ARCHIVE_BYTES - bytes(), codec);
      sources.set(track, { file, id: crypto.randomUUID() });
      sides[index].push(track);
    } catch (error) {
      failures.push(file.name + ' — ' + (error instanceof RangeError ? t.limit : t.error));
    }
  }
  editor.disabled = false;
  render();
  errors.textContent = failures.join('\n');
}

panels.forEach((panel, i) => {
  const picker = panel.querySelector('input')!;
  panel.querySelector('.add')!.addEventListener('click', () => picker.click());
  picker.onchange = () => {
    void add(Array.from(picker.files ?? []), i);
    picker.value = '';
  };
  panel.ondragover = event => { event.preventDefault(); panel.classList.add('drag'); };
  panel.ondragleave = () => panel.classList.remove('drag');
  panel.ondrop = event => {
    event.preventDefault();
    panel.classList.remove('drag');
    void add(Array.from(event.dataTransfer?.files ?? []), i);
  };
});
for (const name of ['dragover', 'drop']) window.addEventListener(name, event => event.preventDefault());
for (const control of [title, artist, lengthSelect]) control.addEventListener('input', update);
distribution.onchange = resetPermissions;
rights.onchange = stream.onchange = () => {
  if (!rights.checked) stream.checked = false;
  distributionKey = undefined;
  refresh();
};

let firstExport = true;
const measure = import.meta.env.PROD && import.meta.env.PUBLIC_TOOL_ANALYTICS === 'studio'
  ? toolEvents('studio', document.querySelector('main')!)
  : undefined;
save.onclick = async event => {
  const publishing = distribution.value === 'download';
  if (publishing && !rights.checked) return;
  const reportResult = measure?.(event);
  editor.disabled = true;
  listen.hidden = true;
  errors.textContent = '';
  status.textContent = t.working;
  stopPreview();
  try {
    const blob = await createPortableTape({
      title: title.value.trim(), publisher: artist.value.trim(), sideCapacityMs: capacity(),
      artwork: booklet.read().artwork, sides,
      distribution: publishing ? {
        confirmed: true, key: distributionKey ??= await createStudioKey(), stream: stream.checked,
      } : undefined,
    });
    reportResult?.('tape_export_succeeded');
    const link = document.createElement('a');
    link.download = title.value.trim().replace(/[\\/:*?"<>|]/g, '-') + (publishing ? '-publishing-' : '-') + codec + '-v0.2.tape';
    const url = URL.createObjectURL(blob);
    link.href = url;
    document.body.append(link);
    window.removeEventListener('beforeunload', preventLoss);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    status.textContent = publishing ? t.prepared : t.portableDone;
    if (firstExport && isLaunchDay()) {
      const feedback = document.createElement('a');
      feedback.className = 'small';
      feedback.href = productHuntUrl;
      feedback.target = '_blank';
      feedback.rel = 'noopener noreferrer';
      feedback.textContent = t.feedback + ' ↗';
      status.append(' ', feedback);
      window.setTimeout(() => feedback.remove(), launchEndsAt - Date.now());
    }
    firstExport = false;
    listen.hidden = false;
    listen.scrollIntoView({ block: 'nearest' });
  } catch (error) {
    reportResult?.('tape_export_failed');
    update();
    errors.textContent = error instanceof RangeError ? t.limit : t.failed;
  } finally {
    editor.disabled = false;
  }
};

const adapter: WorkspaceAdapter = {
  dirty: () => changed,
  markSaved() {
    changed = false;
    window.removeEventListener('beforeunload', preventLoss);
  },
  capture() {
    if (editor.disabled) throw new Error(t.working);
    const design = booklet.read(true);
    const format = capacity() === 900000 ? 'C30' : capacity() === 1800000 ? 'C60' : 'C90';
    return captureProject(title.value, artist.value, format, sides, sources, design.active ? design.artwork : undefined);
  },
  async load(project, files) {
    if (editor.disabled) throw new Error(t.working);
    editor.disabled = true;
    stopPreview();
    try {
      const next = await prepareProject(project, files, sources, codec, decode);
      title.value = project.title;
      artist.value = project.publisher;
      lengthSelect.value = String(Number(project.format.slice(1)) * 30000);
      [sides[0], sides[1]] = next.sides;
      booklet.restore(next.art, trackLinks());
      distribution.value = 'private';
      errors.textContent = '';
      render();
      // File pickers can complete an online plan with masters that still exist only in this tab.
      if (project.sides.A.every(t => t.file) && project.sides.B.every(t => t.file)) adapter.markSaved();
    } finally {
      editor.disabled = false;
    }
  },
};

async function initialize() {
  // Both representations sign the same little-endian 48 kHz source format.
  if (new Uint8Array(new Int16Array([1]).buffer)[0] !== 1) throw new Error();
  await createStudioKey();
  distribution.value = 'private';
  const player = new Audio();
  const opus = Boolean(player.canPlayType('audio/ogg; codecs=opus')) && await supportsOpus();
  const flac = Boolean(player.canPlayType('audio/flac'));
  if (!opus && !flac) throw new Error();
  quality.querySelector<HTMLOptionElement>('[value="opus"]')!.disabled = !opus;
  quality.querySelector<HTMLOptionElement>('[value="flac"]')!.disabled = !flac;
  codec = opus ? 'opus' : 'flac';
  quality.value = codec;
  document.querySelector<HTMLElement>('#unavailable')!.hidden = opus;
  editor.disabled = false;
  resetPermissions();
}
initialize().then(() => setupWorkspace(adapter), () => {
  const notice = document.querySelector<HTMLElement>('#unavailable')!;
  notice.textContent = t.unsupported;
  notice.hidden = false;
  status.textContent = t.unsupported;
});
