import { copy, type Language } from './copy';
import { checkProject, projectSchema, timing, type Project, type ProjectTrack } from './project';
import { sunoCopy } from './suno-copy';
import { workspaceCopy } from './workspace-copy';
import type { Saved } from './workspace';

type Side = 'A' | 'B';
type Song = ProjectTrack & { sunoId: string };
type Pick = { side: Side; index: number; track: ProjectTrack; label: string; input: HTMLInputElement };
type Bridge = {
  run(work: () => Promise<string | void>, failure?: string): Promise<void>;
  request(path: string, data?: unknown): Promise<Response>;
  clock(seconds?: number): string;
  draft(): Saved | undefined;
  hasPreview(): boolean;
  manual(key: string): boolean;
  plan(project: Project): void;
  attach(saved: Saved, side: Side, index: number, file: File): Promise<void>;
  refresh(): void;
};
const sides = ['A','B'] as const;

// Decode one recording at a time. Avoid linking a different cut. MP3 encoder
// padding can shift the end slightly.
async function recording(response: Response, format: string, seconds?: number) {
  const blob = await response.blob();
  if (!blob.size || blob.size > 256 * 1024 ** 2) throw new Error();
  const audio = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await blob.arrayBuffer());
  if (!audio.duration || audio.duration > 2700 || (seconds && Math.abs(audio.duration - seconds) > 2)) throw new Error();
  return new File([blob], 'suno.' + format, { type: blob.type });
}

export function setupSuno(lang: Language, bridge: Bridge) {
  const t = sunoCopy(lang);
  const local = copy(lang);
  const ws = workspaceCopy(lang);
  const el = <T extends HTMLElement = HTMLElement>(key: string) => document.getElementById('ws-suno-' + key) as T;
  const button = (key: string) => el<HTMLButtonElement>(key);
  const panel = document.querySelector<HTMLDetailsElement>('#ws-suno')!;
  const feedback = el('feedback');
  const title = el<HTMLInputElement>('title');
  const length = el<HTMLSelectElement>('length');
  const order: Record<Side, Song[]> = { A: [], B: [] };
  let choices: Pick[] = [];
  let cursor: string | undefined;
  let stop = false;

  function clearLibrary() {
    cursor = undefined;
    order.A = []; order.B = [];
    title.value = '';
    length.value = 'C30';
    el('songs').replaceChildren();
    el('order').replaceChildren();
    el('planner').hidden = true;
  }
  function connection(connected: boolean) {
    el('guest').hidden = connected;
    el('connected').hidden = !connected;
    feedback.replaceChildren();
    if (!connected) clearLibrary();
  }
  function report(message: string) {
    const line = document.createElement('p');
    line.textContent = message;
    feedback.append(line);
  }
  async function problem(response: Response): Promise<{ error?: string; approval?: string }> {
    return response.json().catch(() => ({}));
  }
  function explain(code?: string) {
    switch (code) {
      case 'quota_exhausted': return t.quota;
      case 'no_permission': case 'invalid_asset': return t.permission;
      case 'format_unsupported': case 'plan_required': return t.planRequired;
      case 'rate_limited': case 'daily_limit_exceeded': return t.rate;
      case 'processing': return t.processing;
      case 'disconnected': connection(false); return t.disconnected;
      default: return t.failed;
    }
  }
  button('status').onclick = () => bridge.run(async () => {
    const response = await bridge.request('status');
    if (!response.ok) return explain((await problem(response)).error);
    const connected = (await response.json()).connected === true;
    connection(connected);
    if (!connected) report(t.disconnected);
  });
  button('disconnect').onclick = () => bridge.run(async () => {
    const response = await bridge.request('disconnect', {});
    if (!response.ok) return explain((await problem(response)).error);
    connection(false);
  });

  function row(text: string) {
    const line = document.createElement('div');
    line.className = 'suno-row';
    const name = document.createElement('span');
    name.textContent = text;
    line.append(name);
    return line;
  }
  function action(label: string, description: string, click: () => void) {
    const control = document.createElement('button');
    control.type = 'button';
    control.textContent = label;
    control.setAttribute('aria-label', description);
    control.onclick = click;
    return control;
  }
  function newProject(): Project {
    return { title: title.value.trim(), publisher: '', format: length.value as Project['format'], sides: order };
  }
  function renderOrder() {
    const list = el('order');
    list.replaceChildren();
    for (const { side, knownSeconds, remainingSeconds } of timing(newProject())) {
      const heading = document.createElement('h4');
      heading.textContent = local.side + ' ' + side + ' · ' + bridge.clock(knownSeconds) + ' / ' + bridge.clock(knownSeconds + remainingSeconds);
      list.append(heading);
      order[side].forEach((song, i) => {
        const name = side + (i + 1) + ' · ' + song.title;
        const line = row(name);
        line.append(action('×', local.remove + ' ' + name, () => {
          order[side].splice(i, 1);
          renderOrder();
        }));
        list.append(line);
      });
    }
  }
  length.onchange = renderOrder;
  function loadLibrary(more: boolean) {
    return bridge.run(async () => {
      const response = await bridge.request('library', more ? { cursor } : {});
      if (!response.ok) return explain((await problem(response)).error);
      const data: { tracks: Song[]; cursor?: string } = await response.json();
      const list = el('songs');
      if (!more) list.replaceChildren();
      for (const song of data.tracks) {
        const text = song.title + ' · ' + bridge.clock(song.seconds);
        const line = row(text);
        for (const side of sides) {
          const add = action('+ ' + side, local.add + ' · ' + local.side + ' ' + side + ' · ' + text, () => {
            if (order.A.length + order.B.length >= 254) return;
            order[side].push(song);
            renderOrder();
          });
          add.dataset.side = side;
          line.append(add);
        }
        list.append(line);
      }
      if (!list.childElementCount) list.textContent = t.empty;
      cursor = data.cursor;
      button('more').hidden = !cursor;
      el('planner').hidden = false;
      renderOrder();
    });
  }
  button('library').onclick = () => loadLibrary(false);
  button('more').onclick = () => loadLibrary(true);
  button('plan').onclick = () => bridge.run(async () => {
    const project = checkProject(projectSchema.parse(newProject()), true);
    if (bridge.hasPreview() && !confirm(t.replace)) return;
    bridge.plan(project);
    el('planner').hidden = true;
  }, ws.invalid);

  function sync() {
    for (const { side, index, input } of choices) input.disabled = bridge.manual(side.toLowerCase() + (index + 1));
    button('import').disabled = !choices.some(({input}) => input.checked && !input.disabled);
  }
  function preview() {
    const saved = bridge.draft();
    const list = el('tracks');
    list.replaceChildren();
    feedback.replaceChildren();
    choices = [];
    el('draft').textContent = saved?.project.title ?? '';
    if (saved) {
      for (const side of sides) {
        saved.project.sides[side].forEach((track, index) => {
          if (!track.sunoId || track.file) return;
          const label = side + (index + 1) + ' · ' + track.title + ' · ' + bridge.clock(track.seconds);
          const input = document.createElement('input');
          input.type = 'checkbox';
          input.checked = true;
          input.onchange = sync;
          const container = document.createElement('label');
          container.append(input, label);
          list.append(container);
          choices.push({ side, index, track, label, input });
        });
      }
    }
    el('selection').hidden = !choices.length;
    if (choices.length) panel.open = true;
    sync();
  }
  button('stop').onclick = () => { stop = true; button('stop').disabled = true; };
  button('import').onclick = () => bridge.run(async () => {
    const saved = bridge.draft();
    const selected = choices.filter(({input}) => input.checked && !input.disabled);
    if (!saved || !selected.length) return;
    const format = el<HTMLSelectElement>('format').value;
    if (!confirm([t.confirm, saved.project.title, format.toUpperCase() + ' · ' + selected.length].join('\n'))) return;
    feedback.replaceChildren();
    const messages: string[] = [];
    stop = false;
    button('stop').hidden = button('stop').disabled = false;
    let changed = false;
    try {
      for (const [position, pick] of selected.entries()) {
        if (stop) break;
        const { side, index, track, label } = pick;
        feedback.textContent = (position + 1) + '/' + selected.length + ' · ' + label;
        const data = { projectId: saved.id, revision: saved.revision, side, index, format };
        let response = await bridge.request('download', data);
        let issue: Awaited<ReturnType<typeof problem>> = response.ok ? {} : await problem(response);
        if (response.status === 402 && issue.error === 'requires_credit' && issue.approval) {
          if (stop || !confirm([t.approve, label, format.toUpperCase() + ' · Suno ID ' + track.sunoId].join('\n'))) {
            messages.push(label + ' · ' + t.skipped);
            continue;
          }
          response = await bridge.request('download', { ...data, approval: issue.approval });
          issue = response.ok ? {} : await problem(response);
        }
        if (!response.ok) {
          messages.push(label + ' · ' + explain(issue.error));
          if (['rate_limited','daily_limit_exceeded','disconnected','quota_exhausted'].includes(issue.error ?? '')) break;
          continue;
        }
        const file = await recording(response, format, track.seconds).catch(() => null);
        if (!file) {
          messages.push(label + ' · ' + t.mismatch);
          continue;
        }
        await bridge.attach(saved, side, index, file);
        changed = true;
        messages.push(label + ' · ' + t.saved);
      }
    } finally {
      button('stop').hidden = true;
      if (changed) {
        const unchecked = new Set(choices.filter(p => !p.input.checked).map(p => p.side + p.index));
        bridge.refresh();
        for (const pick of choices) if (unchecked.has(pick.side + pick.index)) pick.input.checked = false;
        sync();
      }
      feedback.replaceChildren();
      for (const message of messages) report(message);
    }
  });
  return { preview, sync, reset() { connection(false); preview(); panel.open = false; } };
}
