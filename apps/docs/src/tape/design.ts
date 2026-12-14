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
const artwork = new Map<string, { src: string; width: number; height: number }>();
const cassette = document.querySelector<SVGSVGElement>('#mounted')!;
const print = cassette.querySelector<SVGSVGElement>('#print')!;
let mounted: Design | undefined;

export function showCassetteSide(side: 'A' | 'B') {
  if (!mounted || cassette.dataset.side === side) return;
  const type = mounted.labels ? mounted.faceTypes?.[side] ?? 'label' : 'inlay';
  const id = mounted.labels?.[side] ?? mounted.cover;
  cassette.dataset.side = side;
  cassette.dataset.faceType = type;
  const image = cassette.querySelector(`[data-face="${type}"]`)!;
  const art = artwork.get(id)!;
  image.setAttribute('href', art.src);
  if (type === 'full') {
    print.setAttribute('viewBox', `0 0 ${art.width} ${art.height}`);
    image.setAttribute('width', String(art.width));
    image.setAttribute('height', String(art.height));
  }
  const holes = mounted.spindles?.[side];
  cassette.toggleAttribute('data-spindles', !!holes);
  if (holes) {
    const openings = print.querySelectorAll('mask circle');
    const sockets = print.querySelectorAll('.sockets use');
    for (const [i, x] of [holes.leftX, holes.rightX].entries()) {
      openings[i].setAttribute('cx', String(x));
      openings[i].setAttribute('cy', String(holes.y));
      openings[i].setAttribute('r', String(holes.radius));
      sockets[i].setAttribute('transform', `translate(${x} ${holes.y}) scale(${holes.radius / 16})`);
    }
  }
  cassette.setAttribute('aria-description', mounted.images[id].alt);
  cassette.setAttribute('aria-label', t('Cassette · Side ') + side);
  cassette.querySelector('text')!.textContent = side;
}

export function clearDesign() {
  panel.hidden = true;
  dialog.close();
  enlarged.removeAttribute('src');
  delete cassette.dataset.side;
  mounted = undefined;
  delete cassette.dataset.faceType;
  delete cassette.dataset.spindles;
  cassette.removeAttribute('aria-description');
  cassette.setAttribute('aria-label', t('Cassette'));
  for (const image of cassette.querySelectorAll('image')) image.removeAttribute('href');
  for (const section of [sleeve, labels, page, contents]) section.replaceChildren();
  previous.onclick = next.onclick = contents.onchange = null;
  for (const art of artwork.values()) URL.revokeObjectURL(art.src);
  artwork.clear();
}

export function displayDesign(manifest: Manifest, design: Design, images: Map<string, Uint8Array>) {
  function plate(id: string, caption: string) {
    if (!artwork.has(id)) {
      const bytes = images.get(id)!;
      const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
      artwork.set(id, {
        src: URL.createObjectURL(new Blob([bytes.slice()], { type: 'image/png' })),
        width: header.getUint32(16), height: header.getUint32(20),
      });
    }
    const button = document.createElement('button');
    const img = Object.assign(document.createElement('img'), artwork.get(id)!);
    img.alt = design.images[id].alt;
    // Keep the relative widths of the unfolded panels at a common height.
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
  if (design.labels) {
    for (const side of ['A', 'B'] as const) {
      const caption = design.faceTypes?.[side] === 'full'
        ? t(`Side ${side} artwork`)
        : t(`Side ${side} label`);
      labels.append(plate(design.labels[side], caption));
    }
  }

  // The mounted cassette reuses the verified local URLs of the enlarged plates.
  mounted = design;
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
