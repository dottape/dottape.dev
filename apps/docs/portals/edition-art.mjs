import artwork from './artwork.json' with { type: 'json' };
import { demos } from '../registry/pins.mjs';

const names = {
  en: ['Side', 'Cover'], it: ['Lato', 'Copertina'],
  fr: ['Face', 'Couverture'], es: ['Cara', 'Portada'],
};
const png = image => '/art/' + image.sha256 + '.png';
const design = pin => artwork[pin.edition]?.archive === pin.archive ? artwork[pin.edition] : null;

// Same front shell and print coordinates as EditionCassette.astro in the Playground.
// Paint opaque spindle sockets over the print so repeated previews need no SVG IDs.
function full(image, holes) {
  const sockets = holes ? [holes.leftX, holes.rightX].map(x =>
    `<g transform="translate(${x} ${holes.y}) scale(${holes.radius / 16})">
      <circle r="16" fill="#fbfbf8"/>
      ${[0,60,120].map(a => `<path d="M0 -16v5M0 16v-5" transform="rotate(${a})" stroke="currentColor" stroke-width="4"/>`).join('')}
    </g>`).join('') : '';
  return `<svg x="119" y="109" width="462" height="228" viewBox="0 0 ${image.width} ${image.height}">
    <image href="${png(image)}" width="${image.width}" height="${image.height}"/>${sockets}</svg>`;
}

export function cassette(pin, lang, side = 'A') {
  const art = design(pin);
  const use = id => `<use href="/cassette-${lang}.svg#${id}"/>`;
  const label = art?.images[side];
  const face = art?.faces[side];
  const cover = art?.images.cover;
  const width = cover ? 333 * cover.width / cover.height : 0;
  const print = face?.type === 'full' ? full(label, face.spindles) :
    `${use('label-frame')}
    <path d="M119 215h462M119 219h462" stroke="currentColor" stroke-width="1.4"/>
    <g transform="translate(0 28)">${use('transport')}${use('reels')}</g>
    ${label ? `<image href="${png(label)}" x="125" y="129" width="450" height="82"/>` :
      `<text x="144" y="183" fill="currentColor" font-size="38" font-weight="bold">${side} · ${pin.title}</text>`}`;
  return `<svg class="edition-tape" viewBox="87 89 ${cover ? 553 + width : 526} 339" aria-hidden="true" focusable="false" color="#181a1b" stroke="none" fill="none">
    ${use('shell')}${use('lower-shell')}${print}
    ${cover ? `<image class="edition-cover" href="${png(cover)}" x="637" y="92" width="${width}" height="333"/>` : ''}
  </svg>`;
}

export function preview(id, lang) {
  const [edition, side] = id.split('/');
  const pin = demos.find(item => item.edition === edition);
  if (!pin) return '';
  return `<span class="edition-preview">${cassette(pin, lang, side === 'B' ? 'B' : 'A')}</span>`;
}

export function gallery(pin, lang, url) {
  const art = design(pin);
  const [face, cover] = names[lang];
  const selected = art && url.searchParams.get('face') === 'B' ? 'B' : 'A';
  if (!art) return `<div class="registry-visual">${cassette(pin, lang)}</div>`;
  const sides = ['A','B'];
  return `<div class="edition-gallery">
    ${sides.map(side => `<div class="registry-visual" data-face="${side}">${cassette(pin, lang, side)}</div>`).join('')}
    <div class="edition-switch" role="group" aria-label="${pin.title}">
      ${sides.map(side => `<label><input type="radio" name="face" value="${side}"${side === selected ? ' checked' : ''}> ${face} ${side}</label>`).join('')}
      <a href="${png(art.images.cover)}">${cover} ↗</a>
    </div>
  </div>`;
}

export const editionCSS = `
.edition-tape{display:block;width:100%;height:auto;color:#181a1b}
.edition-preview{display:block;flex:none;width:clamp(5rem,9vw,7.5rem)}
.edition-tape:not(:has(.edition-cover)){width:68%;margin-inline:auto}
.edition-gallery{min-width:0}
.edition-gallery [data-face="B"],
.edition-gallery:has([value="B"]:checked) [data-face="A"]{display:none}
.edition-gallery:has([value="B"]:checked) [data-face="B"]{display:grid}
.edition-switch{display:flex;align-items:center;gap:1.2rem;border-bottom:1px solid var(--divider)}
.edition-switch label{padding:.8rem 0;font-weight:bold;cursor:pointer;border-bottom:3px solid transparent}
.edition-switch label:has(:checked),.edition-switch label:hover{border-color:var(--accent)}
.edition-switch input{accent-color:var(--accent);margin:0;cursor:pointer}
.edition-switch a{margin-left:auto;font:500 .85rem var(--mono)}
`;
