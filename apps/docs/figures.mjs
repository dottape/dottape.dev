import { localDrawing } from './artwork.mjs';
import { renderMermaidSVG } from 'beautiful-mermaid';
import { readFileSync } from 'node:fs';

const paper = '#fbfbf8';
const ink = '#181a1b';
const theme = {
  bg: paper, fg: ink, line: ink, border: ink, accent: ink, muted: '#474a48',
  surface: paper, font: 'Arial', padding: 28, nodeSpacing: 30, layerSpacing: 36,
};
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function diagram(code, title, alt) {
  // Keep the type local, including when a reader opens the SVG on its own.
  const svg = renderMermaidSVG(code, theme).replace(/^\s*@import url\([^)]*\);/gm, '');
  return svg.replace('<style>', `<title>${escape(title)}</title>
<desc>${escape(alt)}</desc>
<defs>
  <pattern id="grid" width="12" height="12" patternUnits="userSpaceOnUse">
    <circle cx="6" cy="6" r=".65" fill="#c7cac6"/>
  </pattern>
  <path id="cross" d="M-5 0H5M0-5V5" stroke="${ink}" stroke-width=".8"/>
</defs>
<rect width="100%" height="100%" fill="url(#grid)"/>
<use href="#cross" x="13" y="13"/>
<use href="#cross" x="13" y="100%" transform="translate(0 -13)"/>
<style>
  svg text { font-family: 'Helvetica Neue', Arial, sans-serif; }
  svg .node text, svg .actor text { font-weight: 600; }
  svg .actor rect { rx: 0; ry: 0; }
  svg .message text { paint-order: stroke; stroke: ${paper}; stroke-width: 5; fill: ${ink}; }
  svg .node rect { stroke-width: 1; }
  svg .node[data-id="focus"] rect { fill: ${ink}; }
  svg .node[data-id="focus"] text { fill: ${paper}; }`);
}

// Authors use plain Markdown images or fenced Mermaid with two caption comments.
// Only the website projection adds the drawing frame and full-size link.
export function renderFigures(markdown, emit, lang = 'en') {
  const fullSize = { en: 'Open full-size drawing', it: 'Ingrandisci il disegno', fr: 'Agrandir le dessin', es: 'Ampliar el dibujo' };
  function sheet(number, title, alt, svg) {
    const name = `fig-${number}${lang === 'en' ? '' : '-' + lang}.svg`;
    const [, width, height] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    // Let the viewBox fill the viewport when the standalone file is opened.
    emit(name, svg.replace(/^<svg [^>]+>/, tag => tag.replace(/ (?:width|height)="[\d.]+"/g, '')));
    const url = '/drawings/' + name;
    const colour = svg.includes('data-colour="original"') ? ' data-colour="original"' : '';
    const img = `<img${colour} src="${url}" alt="${escape(alt)}" width="${Math.round(Number(width))}" height="${Math.round(Number(height))}" loading="lazy" decoding="async" />`;
    const caption = `<figcaption><span>Fig. ${number}</span><span>${escape(title)}</span><span aria-hidden="true">↗</span></figcaption>`;
    return `<figure class="dt-sheet"><a href="${url}" title="${fullSize[lang]}">${img}</a>${caption}</figure>`;
  }
  return markdown.replace(/^!\[([^\n]+?)\]\((?:\.\.?\/)?figures\/([a-z-]+\.svg) "Fig\. (\d+) · ([^"\n]+)"\)$/gm,
    (_, alt, file, number, title) => sheet(number, title, alt,
      localDrawing(readFileSync(new URL('../../docs/figures/' + file, import.meta.url), 'utf8'), lang, [escape(title), escape(alt)])))
    .replace(/^```mermaid\n([\s\S]*?)\n```$/gm, (_, body) => {
      const match = /^%% Fig\. (\d+) · (.+)\n%% (.+)\n([\s\S]+)$/.exec(body);
      if (!match) throw new Error('Mermaid figures need a numbered caption and an accessible description.');
      const [, number, title, alt, code] = match;
      return sheet(number, title, alt, diagram(code, title, alt));
    });
}
