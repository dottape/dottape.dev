import { t } from '../i18n/current';
import type { Manifest, Design } from './manifest';

const node = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const panel = node('design');
const sleeve = node('sleeve');
const labels = node('labels');
const booklet = node('booklet');
const page = node('book-page');
const contents = node<HTMLSelectElement>('contents');
const next = node<HTMLButtonElement>('next-page');
const previous = node<HTMLButtonElement>('previous-page');
const dialog = node<HTMLDialogElement>('art-detail');
const enlarged = node<HTMLImageElement>('enlarged');
const urls = new Map<string, string>();
const cassette = document.querySelector<SVGSVGElement>('#mounted')!;

export function showCassetteSide(side: 'A' | 'B') {
  if (panel.hidden || cassette.dataset.side === side) return;
  cassette.dataset.side = side;
  cassette.setAttribute('aria-label', t('Cassette · Side ') + side);
  cassette.querySelector('text')!.textContent = side;
}

export function clearDesign() {
  panel.hidden = true;
  dialog.close();
  enlarged.removeAttribute('src');
  delete cassette.dataset.side;
  cassette.classList.remove('cover-only');
  cassette.setAttribute('aria-label', t('Cassette'));
  for (const image of cassette.querySelectorAll('image')) image.removeAttribute('href');
  for (const section of [sleeve, labels, page, contents]) section.replaceChildren();
  previous.onclick = next.onclick = contents.onchange = null;
  for (const url of urls.values()) URL.revokeObjectURL(url);
  urls.clear();
}

export function displayDesign(manifest: Manifest, design: Design, images: Map<string, Uint8Array>) {
  function plate(id: string, caption: string) {
    const bytes = images.get(id)!;
    if (!urls.has(id)) urls.set(id, URL.createObjectURL(new Blob([bytes.slice()], { type: 'image/png' })));
    const button = document.createElement('button');
    const img = document.createElement('img');
    img.src = urls.get(id)!;
    img.alt = design.images[id].alt;
    // Keep the relative widths of the unfolded panels at a common height.
    const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    img.width = header.getUint32(16);
    img.height = header.getUint32(20);
    button.style.flexGrow = String(img.width / img.height);
    button.title = t('Open ') + caption;
    button.setAttribute('aria-haspopup', 'dialog');
    button.onclick = () => {
      node('art-heading').textContent = caption;
      enlarged.src = img.src;
      node('art-description').textContent = img.alt;
      dialog.showModal();
    };
    button.append(img);
    return button;
  }

  panel.hidden = false;
  node('image-count').textContent = images.size + (images.size === 1 ? t(' image verified') : t(' images verified'));
  if (design.back) sleeve.append(plate(design.back, t('Back cover')));
  if (design.spine) sleeve.append(plate(design.spine, t('Spine')));
  sleeve.append(plate(design.cover, t('Front cover')));
  if (design.labels) labels.append(plate(design.labels.A, t('Side A label')), plate(design.labels.B, t('Side B label')));

  // Use only the same verified local image URLs as the unfolded artwork.
  const faces = design.labels ?? { inlay: design.cover };
  for (const [face, id] of Object.entries(faces)) {
    cassette.querySelector(`[data-face="${face}"]`)!.setAttribute('href', urls.get(id)!);
  }
  cassette.classList.toggle('cover-only', !design.labels);
  showCassetteSide('A');

  const pages = design.pages ?? [];
  booklet.hidden = !pages.length;
  if (!pages.length) return;
  for (const [i, entry] of pages.entries()) contents.add(new Option((i + 1) + '. ' + entry.title, String(i)));

  function turn(index: number) {
    const { kind, title, text, image, track } = pages[index];
    contents.selectedIndex = index;
    previous.disabled = !index;
    next.disabled = index === pages.length - 1;
    node('page-number').textContent = t('Page ') + (index + 1) + ' / ' + pages.length;
    const context = document.createElement('small');
    context.textContent = t(kind);
    if (track) {
      const side = manifest.sides.find(side => side.label === track.side)!;
      context.textContent += ' · ' + track.side + String(track.index + 1).padStart(2, '0') + ' · ' + side.items[track.index].title;
    }
    const heading = document.createElement('h3');
    heading.dir = 'auto';
    heading.textContent = title;
    const copy = document.createElement('p');
    copy.dir = 'auto';
    copy.textContent = text;
    page.replaceChildren(context, heading);
    if (image) page.append(plate(image, title));
    page.append(copy);
  }
  contents.onchange = () => turn(contents.selectedIndex);
  previous.onclick = () => turn(contents.selectedIndex - 1);
  next.onclick = () => turn(contents.selectedIndex + 1);
  turn(0);
}
