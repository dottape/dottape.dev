import type { WorkspaceAdapter } from './adapter';
import { copy, type Language } from './copy';
import { assetKeys, checkProject, projectSchema, type Project } from './project';
import { workspaceCopy } from './workspace-copy';
import { setupSuno } from './suno';
import { cloud } from './cloud';

type Version = { id: string; revision: number };
type Creator = Version & { name: string; kind: 'artist' | 'creator'; bio: string };
type Summary = Version & { title: string; format: Project['format']; updated: number; creator: string | null };
type Library = { creators: Creator[]; projects: Summary[] };
type Parts = Record<string, string[]>;
type Active = Version & { title: string; originals: WeakMap<File, string[]> };
export type Saved = Version & { project: Project; creator: string | null; files: Parts };
const chunk = 32 * 1024 ** 2;
const api = '/api/studio/';
let session = '';

class RequestError extends Error {
  status: number;
  constructor(status: number) {
    super();
    this.status = status;
  }
}

async function request(path: string, method = 'GET', body?: unknown) {
  const blob = body instanceof Blob;
  const headers = new Headers();
  if (body !== undefined) headers.set('Content-Type', blob ? 'application/octet-stream' : 'application/json');
  if (path.startsWith(api) && path !== api + 'workspace') {
    if (!session) throw new RequestError(401);
    headers.set('X-Studio-Session', session);
  }
  const response = await fetch(path, {
    method, cache: 'no-store', credentials: 'same-origin', redirect: 'error', headers,
    body: blob ? body : JSON.stringify(body),
  }).catch(() => { throw new RequestError(0); });
  if (!response.ok && path.startsWith(api + 'suno/')) {
    // An expired Suno connection is independent of the .tape browser session.
    if (response.status === 401 && (await response.clone().json().catch(() => null))?.error !== 'disconnected')
      throw new RequestError(401);
    if (response.status === 409 || response.status === 413) throw new RequestError(response.status);
    return response;
  }
  if (!response.ok) throw new RequestError(response.status);
  return response;
}
async function json<T>(path: string, method?: string, data?: unknown): Promise<T> {
  const response = await request(api + path, method, data);
  return response.json();
}

function fileIndex(files: Map<string, File>, parts: Parts) {
  const index = new WeakMap<File, string[]>();
  for (const [key, file] of files) if (parts[key]) index.set(file, parts[key]);
  return index;
}

function changes(files: Map<string, File>, existing?: Active) {
  const parts: Parts = {};
  const pending = new Map<string, File>();
  const used = new Set<string[]>();
  const originals = [...files.values()];
  if (originals.some(file => !file.size || file.size > 8 * chunk) ||
      originals.reduce((total, file) => total + file.size, 0) > 2 * 1024 ** 3) throw new RequestError(413);
  for (const [key, file] of files) {
    const ids = existing?.originals.get(file);
    // Archive positions can change. One stored part may only appear once.
    if (ids && !used.has(ids)) {
      parts[key] = ids;
      used.add(ids);
    } else pending.set(key, file);
  }
  return { parts, pending };
}

async function upload({ parts, pending }: ReturnType<typeof changes>) {
  for (const [key, file] of pending) {
    parts[key] = [];
    for (let offset = 0; offset < file.size; offset += chunk) {
      const part = await json<{ id: string }>('files', 'POST', file.slice(offset, offset + chunk));
      parts[key].push(part.id);
    }
  }
  return parts;
}

async function originals(saved: Saved) {
  const files = new Map<string, File>();
  let total = 0;
  for (const key of assetKeys(saved.project)) {
    const ids = saved.files[key];
    if (!Array.isArray(ids) || !ids.length || ids.length > 8) throw new Error();
    const parts: Blob[] = [];
    for (const id of ids) {
      if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error();
      const response = await request(api + 'files/' + id);
      const part = await response.blob();
      total += part.size;
      if (!part.size || part.size > chunk || total > 2 * 1024 ** 3) throw new Error();
      parts.push(part);
    }
    files.set(key, new File(parts, key));
  }
  return files;
}

function clock(seconds: number | undefined) {
  if (seconds === undefined) return '—';
  const rounded = Math.round(seconds);
  return Math.floor(rounded / 60) + ':' + String(rounded % 60).padStart(2, '0');
}

export function setupWorkspace(adapter: WorkspaceAdapter) {
  const lang = document.documentElement.lang as Language;
  const t = workspaceCopy(lang);
  const local = copy(lang);
  const get = <T extends HTMLElement = HTMLElement>(key: string) => document.getElementById('ws-' + key) as T;
  const button = (key: string) => get<HTMLButtonElement>(key);
  const fields = get<HTMLFieldSetElement>('fields');
  const editor = document.querySelector<HTMLFieldSetElement>('#editor')!;
  const publisher = document.querySelector<HTMLInputElement>('#publisher')!;
  const plan = get<HTMLInputElement>('plan');
  const projects = get<HTMLSelectElement>('project');
  const creators = get<HTMLSelectElement>('creator');
  const name = get<HTMLInputElement>('name');
  const kind = get<HTMLSelectElement>('kind');
  const bio = get<HTMLTextAreaElement>('bio');
  const status = get('status');
  const error = get('error');
  const date = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' });
  let library: Library = { creators: [], projects: [] };
  let active: Active | undefined;
  let pending: { project: Project; saved?: Saved; fromLibrary?: boolean } | undefined;
  const matches = new Map<string, HTMLInputElement>();
  const creator = () => library.creators.find(item => item.id === creators.value);
  const selected = () => library.projects.find(item => item.id === projects.value);
  const suno = cloud ? setupSuno(lang, {
    run, clock,
    request: (path, data) => request(api + 'suno/' + path, data === undefined ? 'GET' : 'POST', data),
    draft: () => pending?.saved,
    hasPreview: () => Boolean(pending),
    manual: key => Boolean(matches.get(key)?.files?.length),
    plan(project) {
      preview(project);
      pending!.fromLibrary = true;
    },
    async attach(saved, side, index, file) {
      const project = structuredClone(saved.project);
      const track = project.sides[side][index];
      if (track.file || !track.sunoId || pending?.saved !== saved) throw new RequestError(409);
      const key = side.toLowerCase() + (index + 1);
      if (saved.files[key] || matches.get(key)?.files?.length) throw new RequestError(409);
      track.file = key;
      checkProject(project);
      const added = await upload(changes(new Map([[key, file]])));
      const files = { ...saved.files, ...added };
      const result = await json<Version & { updated: number }>('projects/' + saved.id, 'PUT',
        { project, files, creator: saved.creator, revision: saved.revision });
      Object.assign(saved, { project, files, revision: result.revision });
      const summary = { ...result, title: project.title, format: project.format, creator: saved.creator };
      library.projects = [summary, ...library.projects.filter(p => p.id !== result.id)];
    },
    refresh() {
      const saved = pending?.saved;
      if (!saved) return;
      showProjects(saved.id);
      preview(saved.project, saved, new Map(matches));
    },
  }) : undefined;

  function closePreview() {
    pending = undefined;
    matches.clear();
    suno?.preview();
    get('review').hidden = true;
    get('review-title').textContent = '';
    get('tracks').replaceChildren();
  }
  function showCreator() {
    const c = creator();
    kind.value = c?.kind ?? 'artist';
    name.value = c?.name ?? '';
    bio.value = c?.bio ?? '';
    button('create').hidden = Boolean(c);
    button('edit').hidden = button('remove').hidden = button('credit').disabled = !c;
    showLink();
  }
  function showLink() {
    const item = selected();
    const linked = library.creators.find(c => c.id === item?.creator);
    get('linked').hidden = !item;
    get('linked').textContent = item ? t.linked + ' · ' + (linked?.name ?? t.noCreator) : '';
    button('link').hidden = !item || (item.creator ?? '') === creators.value;
    button('link').textContent = creator() ? t.link : t.unlink;
  }
  function showProject() {
    showLink();
    button('save-plan').hidden = !session || !pending || Boolean(pending.saved);
    button('preview').disabled = button('delete').disabled = !selected();
    button('update').hidden = !active;
    get('current').textContent = active ? t.current + ' · ' + (active.title || local.untitled) : '';
  }
  function showProjects(project: string) {
    projects.replaceChildren(new Option(library.projects.length ? t.choose : t.empty, ''),
      ...library.projects.map(p => new Option([p.title || local.untitled, p.format, date.format(p.updated)].join(' · '), p.id)));
    projects.value = library.projects.some(p => p.id === project) ? project : '';
  }
  function showLibrary(data: Library, profile = creators.value, project = projects.value) {
    library = data;
    showProjects(project);
    creators.replaceChildren(new Option(t.noCreator, ''), ...data.creators.map(c => new Option(c.name, c.id)));
    creators.value = data.creators.some(c => c.id === profile) ? profile : '';
    showCreator();
    showProject();
  }
  function signOut() {
    session = '';
    active = undefined;
    if (pending?.saved || pending?.fromLibrary) closePreview();
    suno?.reset();
    showLibrary({ creators: [], projects: [] });
    get('guest').hidden = false;
    get('session').hidden = get('library').hidden = true;
  }
  async function run(work: () => Promise<string | void>, failure = t.failed) {
    if (fields.disabled) return;
    if (editor.disabled) { error.textContent = t.waiting; return; }
    fields.disabled = true;
    status.textContent = t.busy;
    error.textContent = '';
    try {
      status.textContent = await work() || '';
    } catch (e) {
      status.textContent = '';
      if (e instanceof RequestError && e.status === 401) signOut();
      error.textContent = e instanceof RequestError
        ? e.status === 401 ? t.auth : e.status === 409 ? t.conflict : e.status === 413 ? t.quota : t.failed
        : failure;
    } finally {
      fields.disabled = false;
    }
  }

  function preview(project: Project, saved?: Saved, keep?: Map<string, HTMLInputElement>) {
    closePreview();
    pending = { project, saved };
    if (cloud) showProject();
    get('review-title').textContent = [project.title || local.untitled, project.publisher, project.format].filter(Boolean).join(' · ');
    const ready = () => { button('open').disabled = [...matches.values()].some(picker => !picker.files?.length); };
    for (const side of ['A', 'B'] as const) {
      const group = document.createElement('section');
      const heading = document.createElement('h4');
      heading.textContent = local.side + ' ' + side;
      group.append(heading);
      project.sides[side].forEach((track, i) => {
        const row = document.createElement(track.file ? 'p' : 'label');
        row.textContent = [side + (i + 1), track.title || local.untitled, clock(track.seconds)].join(' · ');
        if (track.file) row.append(' · ' + t.attached);
        else {
          const key = side.toLowerCase() + (i + 1);
          const picker = keep?.get(key) ?? document.createElement('input');
          if (picker.type !== 'file') {
            picker.type = 'file';
            picker.accept = 'audio/*,.wav,.mp3,.m4a,.flac,.ogg';
          }
          picker.onchange = () => { ready(); suno?.sync(); };
          matches.set(key, picker);
          row.append(picker);
        }
        group.append(row);
      });
      get('tracks').append(group);
    }
    ready();
    suno?.preview();
    get('match').textContent = cloud && !saved && [...project.sides.A, ...project.sides.B].some(track => track.sunoId)
      ? t.sunoPlan : t.match;
    get('match').hidden = !matches.size;
    get('review').hidden = false;
    get('review-title').focus();
  }

  button('import').onclick = () => plan.click();
  plan.onchange = () => {
    const file = plan.files?.[0];
    plan.value = '';
    if (!file) return;
    void run(async () => {
      closePreview();
      if (file.size > 1024 ** 2) throw new Error();
      preview(checkProject(projectSchema.parse(JSON.parse(await file.text())), true));
    }, t.invalid);
  };
  button('cancel').onclick = () => { closePreview(); button('import').focus(); };
  button('open').onclick = () => run(async () => {
    if (!pending || (adapter.dirty() && !confirm(t.replace))) return;
    const { project, saved } = pending;
    let files = new Map<string, File>();
    if (saved) {
      editor.disabled = true;
      try { files = await originals(saved); }
      finally { editor.disabled = false; }
    }
    for (const [key, picker] of matches) files.set(key, picker.files![0]);
    await adapter.load(project, files);
    active = saved ? { id: saved.id, revision: saved.revision, title: project.title,
      originals: fileIndex(files, saved.files) } : undefined;
    if (cloud) {
      creators.value = saved?.creator ?? '';
      showCreator();
      showProject();
    }
    closePreview();
    return t.opened;
  }, t.loadError);

  fields.disabled = false;
  if (!cloud) return;

  button('save-plan').onclick = () => run(async () => {
    if (!pending || pending.saved || !session || !confirm(t.confirmPlan + '\n' + pending.project.title)) return;
    const { project } = pending;
    const data = { project, creator: creators.value || null, files: {} };
    const result = await json<Version & { updated: number }>('projects', 'POST', data);
    pending.saved = { ...data, ...result };
    get('match').textContent = t.match;
    suno?.preview();
    const summary = { ...result, title: project.title, format: project.format, creator: data.creator };
    showLibrary({ ...library, projects: [summary, ...library.projects] }, creators.value, result.id);
    return t.savedOk;
  }, t.saveError);
  button('preview').onclick = () => run(async () => {
    const saved = await json<Saved>('projects/' + selected()!.id);
    preview(checkProject(projectSchema.parse(saved.project)), saved);
  }, t.loadError);
  button('connect').onclick = button('refresh').onclick = () => run(async () => {
    const data = await json<Library & { session: string }>('workspace');
    if (!data.session) throw new RequestError(401);
    if (session && data.session !== session) signOut();
    session = data.session;
    showLibrary(data);
    get('guest').hidden = true;
    get('session').hidden = get('library').hidden = false;
  });
  button('logout').onclick = () => run(async () => {
    await request('/account/logout', 'POST');
    signOut();
    return t.signedOut;
  });
  projects.onchange = () => {
    if (pending?.saved) closePreview();
    showProject();
  };
  creators.onchange = showCreator;
  button('link').onclick = () => run(async () => {
    const item = selected();
    const profile = creator();
    const next = profile?.id ?? null;
    if (!item || item.creator === next) return;
    const previous = library.creators.find(c => c.id === item.creator);
    if (!confirm([t.confirmLink, item.title || local.untitled,
      (previous?.name ?? t.noCreator) + ' → ' + (profile?.name ?? t.noCreator)].join('\n'))) return;
    const result = await json<Version & { updated: number }>('projects/' + item.id, 'PATCH',
      { revision: item.revision, creator: next });
    // Only advance an editor or preview that still matches the patched revision.
    if (active?.id === item.id && active.revision === item.revision) active.revision = result.revision;
    const saved = pending?.saved;
    if (saved?.id === item.id && saved.revision === item.revision) {
      saved.revision = result.revision;
      saved.creator = next;
    }
    const updated = { ...item, ...result, creator: next };
    showLibrary({ ...library, projects: [updated, ...library.projects.filter(p => p.id !== item.id)] });
    return t.updated;
  });
  button('credit').onclick = () => {
    if (editor.disabled || !creator()) return;
    publisher.value = creator()!.name;
    publisher.dispatchEvent(new Event('input', { bubbles: true }));
    publisher.focus();
  };

  function saveCreator(existing?: Creator) {
    if (!name.value.trim()) { name.focus(); return; }
    void run(async () => {
      const data = { name: name.value.trim(), kind: kind.value as Creator['kind'], bio: bio.value };
      const result = existing
        ? await json<Version>('creators/' + existing.id, 'PUT', { ...data, revision: existing.revision })
        : await json<Version>('creators', 'POST', data);
      const others = library.creators.filter(c => c.id !== result.id);
      showLibrary({ ...library, creators: [{ ...result, ...data }, ...others] }, result.id);
      return t.updated;
    });
  }
  button('create').onclick = () => saveCreator();
  button('edit').onclick = () => saveCreator(creator());
  button('remove').onclick = () => run(async () => {
    const c = creator();
    if (!c || !confirm(t.confirmDelete + '\n' + c.name)) return;
    await json('creators/' + c.id, 'DELETE', { revision: c.revision });
    showLibrary({ ...library, creators: library.creators.filter(row => row.id !== c.id) }, '');
    return t.deleted;
  });
  button('delete').onclick = () => run(async () => {
    const item = selected();
    if (!item || !confirm(t.confirmDelete + '\n' + (item.title || local.untitled))) return;
    await json('projects/' + item.id, 'DELETE', { revision: item.revision });
    if (active?.id === item.id) active = undefined;
    if (pending?.saved?.id === item.id) closePreview();
    showLibrary({ ...library, projects: library.projects.filter(row => row.id !== item.id) });
    return t.deleted;
  });
  function save(existing?: Active) {
    void run(async () => {
      if (existing && library.projects.find(p => p.id === existing.id)?.revision !== existing.revision)
        throw new RequestError(409);
      const { project, files } = adapter.capture();
      checkProject(projectSchema.parse(project));
      const transfer = changes(files, existing);
      const label = (existing ? existing.title : project.title) || local.untitled;
      if (!confirm((existing ? t.overwrite : t.upload) + '\n' + label + ' · ' +
        ([...transfer.pending.values()].reduce((sum, file) => sum + file.size, 0) / 1024 ** 2).toFixed(1) + ' MiB')) return;
      editor.disabled = true;
      try {
        // The shared browser cookie can change in another tab. Check before sending originals.
        const fresh = await json<Library & { session: string }>('workspace');
        if (fresh.session !== session) throw new RequestError(401);
        if (existing && fresh.projects.find(p => p.id === existing.id)?.revision !== existing.revision)
          throw new RequestError(409);
        const data = { project, files: await upload(transfer), creator: creators.value || null };
        type Result = Version & { updated: number };
        const result = existing
          ? await json<Result>('projects/' + existing.id, 'PUT', { ...data, revision: existing.revision })
          : await json<Result>('projects', 'POST', data);
        const summary = { ...result, title: project.title, format: project.format, creator: data.creator };
        active = { ...summary, originals: fileIndex(files, data.files) };
        adapter.markSaved();
        if (pending?.saved?.id === active.id) closePreview();
        showLibrary({ ...library, projects: [summary, ...library.projects.filter(p => p.id !== result.id)] }, creators.value, active.id);
        return t.savedOk;
      } finally {
        editor.disabled = false;
      }
    }, t.saveError);
  }
  button('save').onclick = () => save();
  button('update').onclick = () => { if (active) save(active); };
}
