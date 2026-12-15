import { setupBooklet } from './booklet';
import { createTape, encodeWav, type Recording } from './archive';
import { MAX_ARCHIVE_BYTES } from '../../docs/src/tape/archive';
import { hash } from '../../docs/src/tape/manifest';
import { createPortableTape, directMaster, stereoMaster, remainingMs, type Track, type Sides } from './portable';
import { encodeOpus, supportsOpus } from './opus';
import { copy, type Language } from './copy';

const t = copy(document.documentElement.lang as Language);
const editor = document.querySelector<HTMLFieldSetElement>('#editor')!;
const title = document.querySelector<HTMLInputElement>('#title')!;
const artist = document.querySelector<HTMLInputElement>('#publisher')!;
const lengthSelect = document.querySelector<HTMLSelectElement>('#length')!;
const quality = document.querySelector<HTMLSelectElement>('#quality')!;
const save = document.querySelector<HTMLButtonElement>('#save')!;
const status = document.querySelector('#status')!;
const errors = document.querySelector('#errors')!;
const panels = Array.from(document.querySelectorAll<HTMLElement>('.side'));
const sides: Sides = [[], []];
const labels = ['A', 'B'];
const sources = new WeakMap<Track, { file: File; id: string }>();
const booklet = setupBooklet(t, editor, title, artist, update);
function syncLinks() {
  booklet.setLinks(sides.flatMap((tracks, i) => tracks.map((track, index) => ({
    id: sources.get(track)!.id, title: track.title, side: i === 0 ? 'A' as const : 'B' as const, index,
  }))));
}
let selection = 'auto';
let outputRate = 44100;
const portable = () => outputRate === 48000;
const media = (track: Track) => 'opus' in track ? track.opus : track.wav;
const bytes = () => sides.flat().reduce((sum, track) => sum + media(track).byteLength, booklet.bytes());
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
  const tracks = sides.flat();
  if (!tracks.length && selection === 'auto') outputRate = 44100;
  const design = booklet.read(portable());
  if (tracks.length || design.active) window.addEventListener('beforeunload', preventLoss);
  else window.removeEventListener('beforeunload', preventLoss);
  document.querySelector<HTMLElement>('#compatibility')!.hidden = !portable();
  document.querySelector('#output-mode')!.textContent = portable()
    ? (design.active ? 'Opus v0.2 · portable-alpha2' : 'Opus v0.2 · test')
    : (outputRate === 22050 ? 'Mono v0.1' : 'WAV v0.1') + (design.active ? ' · illustrated' : '');
  document.querySelector<HTMLElement>('#portable-note')!.hidden = !portable();
  document.querySelector<HTMLElement>('#standard-note')!.hidden = portable();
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
    : tracks.length + design.count > (portable() ? 254 : 255) || bytes() >= MAX_ARCHIVE_BYTES ? t.limit
    : design.problem;
  status.textContent = problem || t.ready;
  save.disabled = Boolean(problem);
}

function preview(track: Track, button: HTMLButtonElement) {
  const wasPlaying = button.getAttribute('aria-pressed') === 'true';
  stopPreview();
  if (wasPlaying) return;
  const url = URL.createObjectURL(new Blob([media(track)], { type: 'opus' in track ? 'audio/ogg' : 'audio/wav' }));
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

function render() {
  stopPreview();
  syncLinks();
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
      input.addEventListener('input', () => { track.title = input.value.trim(); syncLinks(); update(); });
      const timing = document.createElement('span');
      timing.textContent = clock(track.durationMs);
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
  update();
}

async function decode(file: File, remaining: number, rate: number): Promise<Track> {
  if (!file.size) throw new Error();
  const decoder = new OfflineAudioContext(1, 1, rate);
  const buffer = await file.arrayBuffer();
  const name = file.name.replace(/\.[^.]+$/, '').trim().slice(0, 120);
  if (rate === 48000) {
    const pcm = directMaster(buffer) ?? stereoMaster(await decoder.decodeAudioData(buffer));
    const { hex: masterDigest } = await hash(new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength));
    const opus = await encodeOpus(pcm);
    if (opus.length > remaining) throw new RangeError();
    const frames = pcm.length / 2;
    return { title: name, frames, durationMs: frames / 48, opus, masterDigest };
  }
  const audio = await decoder.decodeAudioData(buffer);
  if (audio.numberOfChannels > 2) throw new Error();
  const mono = rate === 22050 && audio.numberOfChannels === 2;
  if (44 + audio.length * (mono ? 1 : audio.numberOfChannels) * 2 > remaining) throw new RangeError();
  const left = audio.getChannelData(0);
  if (mono) {
    const right = audio.getChannelData(1);
    for (let i = 0; i < left.length; i++) left[i] = (left[i] + right[i]) / 2;
  }
  const wav = encodeWav(mono
    ? { sampleRate: rate, numberOfChannels: 1, length: audio.length, getChannelData: () => left }
    : audio);
  return {
    title: name,
    durationMs: Math.round(1000 * audio.length / audio.sampleRate),
    wav,
  };
}

// Stage every conversion before replacing the draft. Always convert the original,
// never a previous lossy rendition. A failed switch leaves both sides untouched.
async function convert(rate: number, extra?: { file: File; index: number }) {
  if (sides.flat().length + Number(Boolean(extra)) > (rate === 48000 ? 254 : 255)) throw new RangeError();
  const next: Sides = [[], []];
  let remaining = MAX_ARCHIVE_BYTES - booklet.bytes();
  async function append(file: File, i: number, original?: Track) {
    status.textContent = t.working + ' ' + file.name;
    const track = await decode(file, remaining, rate);
    if (original) track.title = original.title;
    sources.set(track, original ? sources.get(original)! : { file, id: crypto.randomUUID() });
    next[i].push(track);
    remaining -= media(track).byteLength;
  }
  for (const [i, side] of sides.entries()) {
    for (const track of side) await append(sources.get(track)!.file, i, track);
  }
  if (extra) await append(extra.file, extra.index);
  outputRate = rate;
  sides[0] = next[0];
  sides[1] = next[1];
}

quality.onchange = async () => {
  const requested = quality.value;
  editor.disabled = true;
  errors.textContent = '';
  stopPreview();
  try {
    const rate = requested === 'auto' ? 44100 : Number(requested);
    if (rate !== outputRate) {
      try {
        await convert(rate);
      } catch (error) {
        if (requested !== 'auto' || !(error instanceof RangeError) || !await opusAvailable) throw error;
        if (!portable()) await convert(48000);
      }
    }
    selection = requested;
  } catch (error) {
    quality.value = selection;
    errors.textContent = error instanceof RangeError ? t.limit : t.error;
  } finally {
    editor.disabled = false;
    render();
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
    if (sides.flat().length >= (portable() ? 254 : 255)) { failures.push(t.limit); break; }
    status.textContent = t.working + ' ' + (number + 1) + '/' + files.length + ' · ' + file.name;
    panels[index].querySelector('.clock')!.textContent = t.working + ' ' + (number + 1) + '/' + files.length;
    try {
      try {
        const track = await decode(file, MAX_ARCHIVE_BYTES - bytes(), outputRate);
        sources.set(track, { file, id: crypto.randomUUID() });
        sides[index].push(track);
      } catch (error) {
        if (!(error instanceof RangeError) || portable() || selection !== 'auto' || !await opusAvailable) throw error;
        await convert(48000, { file, index });
      }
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

save.onclick = async () => {
  editor.disabled = true;
  errors.textContent = '';
  status.textContent = t.working;
  stopPreview();
  try {
    const meta = { title: title.value.trim(), publisher: artist.value.trim(), sideCapacityMs: capacity(), artwork: booklet.read(portable()).artwork };
    const blob = portable()
      ? await createPortableTape({ ...meta, sides })
      : await createTape({ ...meta, sides: sides as [Recording[], Recording[]] });
    const link = document.createElement('a');
    link.download = title.value.trim().replace(/[\\/:*?"<>|]/g, '-') + (portable() ? '-opus-v0.2.tape' : '.tape');
    const url = URL.createObjectURL(blob);
    link.href = url;
    document.body.append(link);
    window.removeEventListener('beforeunload', preventLoss);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    status.textContent = portable() ? t.portableDone : t.done;
  } catch (error) {
    update();
    errors.textContent = error instanceof RangeError ? t.limit : t.failed;
  } finally {
    editor.disabled = false;
  }
};
editor.disabled = false;
update();

async function canExportOpus() {
  if (!new Audio().canPlayType('audio/ogg; codecs=opus') || !await supportsOpus()) return false;
  await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
  return new Uint8Array(new Int16Array([1]).buffer)[0] === 1;
}
const opusAvailable = canExportOpus().catch(() => false);
opusAvailable.then(supported => {
  quality.querySelector<HTMLOptionElement>('[value="48000"]')!.disabled = !supported;
  document.querySelector<HTMLElement>('#unavailable')!.hidden = supported;
});
