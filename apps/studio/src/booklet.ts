import { checkPng, type BookletPage, type Spindles } from '../../docs/src/tape/manifest';
import { readPngFile, type Artwork, type Picture } from './artwork';
import type { copy } from './copy';
import { printArtwork } from './print';

type Link = { id: string; title: string; side: 'A' | 'B'; index: number };
type PrintRole = Parameters<typeof printArtwork>[0];
const MiB = 1024 ** 2;

export function setupBooklet(t: ReturnType<typeof copy>, editor: HTMLFieldSetElement,
  title: HTMLInputElement, artist: HTMLInputElement, update: () => void) {
  const section = document.querySelector<HTMLElement>('#design')!;
  const pages = section.querySelector<HTMLElement>('#pages')!;
  const add = section.querySelector<HTMLButtonElement>('#add-page')!;
  const error = section.querySelector('#image-error')!;
  const pictures = new Map<HTMLElement, { bytes: Picture['bytes']; url: string; generated: boolean; spindles?: Spindles }>();
  const panels = Array.from(section.querySelectorAll<HTMLElement>('.panels .picture'));
  const pictureOf = (page: HTMLElement) => page.querySelector<HTMLElement>('.picture')!;
  const rows = () => Array.from(pages.querySelectorAll<HTMLElement>('.book-page'));
  const input = (el: HTMLElement, name: string) => el.querySelector<HTMLInputElement>(name)!;
  const button = (el: HTMLElement, name: string) => el.querySelector<HTMLButtonElement>(name)!;
  const selector = (el: HTMLElement, name: string) => el.querySelector<HTMLSelectElement>(name)!;
  let links: Link[] = [];

  function replace(el: HTMLElement, bytes?: Picture['bytes'], alt = '', generated = false) {
    const old = pictures.get(el);
    if (old) URL.revokeObjectURL(old.url);
    pictures.delete(el);
    const img = el.querySelector('img')!;
    if (bytes) {
      const url = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
      pictures.set(el, { bytes, url, generated });
      img.src = url;
    } else img.removeAttribute('src');
    img.hidden = !bytes;
    img.alt = input(el, '.alt').value = alt;
    const face = input(el, '[type=checkbox]');
    if (face) face.checked = false;
    el.querySelector<HTMLElement>('.picture-fields')!.hidden = !bytes;
    const pick = button(el, '.pick');
    const label = bytes ? t.replaceImage : t.addImage;
    pick.querySelector('span')!.textContent = (bytes ? '' : '＋ ') + label;
    pick.setAttribute('aria-label', label + ' · ' + el.querySelector('strong')!.textContent);
  }

  async function editImages(work: () => Promise<void>) {
    editor.disabled = true;
    error.textContent = '';
    try {
      await work();
    } catch (e) {
      error.textContent = e instanceof RangeError ? t.imageLimit : t.badImage;
    } finally {
      editor.disabled = false;
      update();
    }
  }

  function checkBudget(changes: Map<HTMLElement, Picture['bytes']>) {
    const all = new Map(Array.from(pictures, ([el, pic]) => [el, pic.bytes]));
    for (const [el, bytes] of changes) all.set(el, bytes);
    if (all.size > 32 || [...all.values()].reduce((sum, b) => sum + b.length, 0) > 32 * MiB)
      throw new RangeError();
  }

  function bindPicture(el: HTMLElement) {
    const file = input(el, '[type=file]');
    button(el, '.pick').onclick = () => file.click();
    file.onchange = () => {
      const selected = file.files?.[0];
      file.value = '';
      if (!selected) return;
      void editImages(async () => {
        const bytes = await readPngFile(selected);
        checkBudget(new Map([[el, bytes]]));
        replace(el, bytes);
      }).then(() => input(el, '.alt').focus());
    };
    input(el, '.alt').oninput = event => {
      el.querySelector('img')!.alt = (event.target as HTMLInputElement).value;
    };
    button(el, '.remove-image').onclick = () => {
      error.textContent = '';
      replace(el);
      button(el, '.pick').focus();
      update();
    };
  }
  panels.forEach(bindPicture);
  button(section, '#generate').onclick = () => {
    const name = title.value.trim(), publisher = artist.value.trim();
    if (!name || !publisher) {
      error.textContent = t.needEdition;
      return;
    }
    void editImages(async () => {
      const changes = new Map<HTMLElement, Picture['bytes']>();
      await Promise.all(panels.map(async panel => {
        const old = pictures.get(panel);
        if (panel.dataset.role === 'back' || (old && !old.generated)) return;
        const role = panel.dataset.role as PrintRole;
        const bytes = await printArtwork(role, name, publisher, input(section, '#ink').value);
        checkPng(bytes, role);
        changes.set(panel, bytes);
      }));
      checkBudget(changes);
      for (const [panel, bytes] of changes)
        replace(panel, bytes, [panel.querySelector('strong')!.textContent, name, publisher].join(' · '), true);
    });
  };

  function setLinks(next: Link[]) {
    links = next;
    for (const row of rows()) {
      const select = selector(row, '.track');
      const current = select.value;
      select.replaceChildren(new Option(t.wholeTape, ''), ...links.map(({ id, title, side, index }) =>
        new Option(side + (index + 1) + ' · ' + title, id)));
      if (current && !links.some(link => link.id === current)) {
        const missing = new Option(t.removedTrack, current);
        missing.disabled = true;
        select.add(missing);
      }
      select.value = current;
    }
  }

  function renumber() {
    const list = rows();
    add.disabled = list.length >= 32;
    section.querySelector('#page-count')!.textContent = list.length + ' / 32';
    list.forEach((row, i) => {
      const name = t.page + ' ' + (i + 1);
      row.querySelector('h4')!.textContent = name;
      for (const action of ['.up', '.down', '.remove']) {
        const control = button(row, action);
        control.setAttribute('aria-label', control.title + ' · ' + name);
      }
      button(row, '.up').disabled = i === 0;
      button(row, '.down').disabled = i === list.length - 1;
    });
  }
  function appendPage() {
    const template = section.querySelector<HTMLTemplateElement>('#page-template')!;
    const row = template.content.firstElementChild!.cloneNode(true) as HTMLElement;
    const name = input(row, '.page-title');
    const text = row.querySelector('textarea')!;
    name.oninput = () => { row.querySelector('.proof > strong')!.textContent = name.value; };
    text.oninput = () => { row.querySelector('.proof > p')!.textContent = text.value; };
    bindPicture(pictureOf(row));
    function move(direction: number) {
      if (direction === 0) {
        replace(pictureOf(row));
        row.remove();
      } else if (direction < 0) row.previousElementSibling!.before(row);
      else row.nextElementSibling!.after(row);
      renumber();
      update();
      (direction ? name : add).focus();
    }
    button(row, '.up').onclick = () => move(-1);
    button(row, '.down').onclick = () => move(1);
    button(row, '.remove').onclick = () => move(0);
    pages.append(row);
    return row;
  }
  add.onclick = () => {
    const row = appendPage();
    setLinks(links);
    renumber();
    update();
    input(row, '.page-title').focus();
  };
  section.addEventListener('input', event => {
    if (!(event.target instanceof HTMLInputElement && event.target.type === 'file')) update();
  });
  renumber();

  function picture(el: HTMLElement): Picture | undefined {
    const entry = pictures.get(el);
    if (entry) return { bytes: entry.bytes, alt: input(el, '.alt').value.trim() };
  }

  function restore(art: Artwork, next: Link[]) {
    error.textContent = '';
    for (const row of rows()) replace(pictureOf(row));
    pages.replaceChildren();
    for (const el of panels) {
      const role = el.dataset.role as PrintRole | 'back';
      const pic = art[role];
      replace(el, pic?.bytes, pic?.alt);
      if (pic && (role === 'label-A' || role === 'label-B')) {
        const side = role === 'label-A' ? 'A' : 'B';
        input(el, '[type=checkbox]').checked = art.faceTypes?.[side] === 'full';
        pictures.get(el)!.spindles = art.spindles?.[side];
      }
    }
    const restored = (art.pages ?? []).map(page => {
      const row = appendPage();
      selector(row, '.kind').value = page.kind;
      input(row, '.page-title').value = row.querySelector('.proof > strong')!.textContent = page.title;
      row.querySelector('textarea')!.value = row.querySelector('.proof > p')!.textContent = page.text;
      if (page.image) replace(pictureOf(row), page.image.bytes, page.image.alt);
      return { row, track: page.track };
    });
    setLinks(next);
    for (const { row, track } of restored) {
      if (track) selector(row, '.track').value = links.find(l => l.side === track.side && l.index === track.index)!.id;
    }
    renumber();
  }

  function read(capturing = false) {
    const artwork: Artwork = {};
    let problem = '';
    for (const el of panels) {
      const role = el.dataset.role as PrintRole | 'back';
      const pic = picture(el);
      if (pic) artwork[role] = pic;
      if (pic && input(el, '[type=checkbox]')?.checked) {
        artwork.faceTypes ??= { A: 'label', B: 'label' };
        const side = role === 'label-A' ? 'A' : 'B';
        artwork.faceTypes[side] = 'full';
        const spindles = pictures.get(el)?.spindles;
        if (spindles) (artwork.spindles ??= {})[side] = spindles;
      }
    }
    artwork.pages = rows().map(row => {
      const kind = selector(row, '.kind').value as BookletPage['kind'];
      const title = input(row, '.page-title').value.trim();
      const text = row.querySelector('textarea')!.value;
      const id = selector(row, '.track').value;
      const link = links.find(link => link.id === id);
      if (capturing && id && !link) throw new Error(t.removedTrack);
      if (id && !link) problem = t.removedTrack;
      if (!title || !text.trim()) problem = t.needPage;
      const track = link && { side: link.side, index: link.index };
      return { kind, title, text, ...(track && { track }), image: picture(pictureOf(row)) };
    });
    const active = pictures.size > 0 || artwork.pages.length > 0;
    if (Array.from(pictures.keys()).some(el => !input(el, '.alt').value.trim())) problem = t.needAlt;
    if (!!artwork['label-A'] !== !!artwork['label-B']) problem = t.needLabels;
    if (active && !artwork.cover) problem = t.needCover;
    section.querySelector('#design-problem')!.textContent = problem;
    section.querySelector<HTMLElement>('#design-portable')!.hidden = !active;
    return { artwork, active, problem, count: pictures.size };
  }
  return { read, restore, setLinks, bytes: () => [...pictures.values()].reduce((sum, p) => sum + p.bytes.length, 0) };
}
