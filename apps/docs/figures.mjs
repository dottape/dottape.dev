import { blueprint } from './blueprint-diagrams.mjs';
import { localDrawing } from './artwork.mjs';
import { renderMermaidSVG } from 'beautiful-mermaid';
import { readFileSync } from 'node:fs';

const paper = '#fbfbf8';
const ink = '#181a1b';
const theme = {
  transparent: true,
  bg: paper, fg: ink, line: ink, border: ink, accent: ink, muted: '#474a48',
  surface: paper, font: 'Arial', padding: 28, nodeSpacing: 30, layerSpacing: 36,
};
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function diagram(code, title, alt, number) {
  // Keep the type local, including when a reader opens the SVG on its own.
  const layout = code.startsWith('flowchart TD') ? { ...theme, padding: 14, nodeSpacing: 20 } : theme;
  const svg = renderMermaidSVG(code, layout).replace(/^\s*@import url\([^)]*\);/gm, '');
  return blueprint(svg, number).replace('<style>', `<title>${escape(title)}</title>
<desc>${escape(alt)}</desc>
<style>
  svg text { font-family: 'Helvetica Neue', Arial, sans-serif; }
  svg .node > text, svg .actor > text { font-weight: 600; transform: translateY(5px); }
  svg .reference { font: 500 8.5px SFMono-Regular, Menlo, Consolas, monospace; }
  svg .actor > rect { rx: 0; ry: 0; }
  svg .message text { paint-order: stroke; stroke: ${paper}; stroke-width: 5; fill: ${ink}; }
  svg .edge, svg .lifeline { stroke-width: .8; }
  svg .edge-label rect { stroke: none; }
  svg .node > rect, svg .actor > rect { stroke-width: .8; }
  svg .node[data-id="focus"] > rect { stroke-width: 1.25; }
  svg .node[data-id="focus"] > text { font-weight: 700; }`);
}

// Authors use plain Markdown images or fenced Mermaid with two caption comments.
// Only the website projection adds the drawing frame and caption.
export function renderFigures(markdown, emit, lang = 'en') {
  function sheet(number, title, alt, svg, flow = false) {
    const name = `fig-${number}${lang === 'en' ? '' : '-' + lang}.svg`;
    const [, width, height] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    // Let the viewBox fill the viewport when the standalone file is opened.
    emit(name, svg.replace(/^<svg [^>]+>/, tag => tag.replace(/ (?:width|height)="[\d.]+"/g, '')));
    const url = '/drawings/' + name;
    const colour = svg.includes('data-colour="original"') ? ' data-colour="original"' : '';
    const img = `<img${colour} src="${url}" alt="${escape(alt)}" width="${Math.round(Number(width))}" height="${Math.round(Number(height))}" loading="lazy" decoding="async" />`;
    const caption = `<figcaption><span>Fig. ${number}</span><span>${escape(title)}</span></figcaption>`;
    const note = flow ? `<p class="diagram-note" aria-hidden="true">${escape(alt)}</p>` : '';
    return `<figure class="dt-sheet"${flow ? ' data-diagram' : ''}>${img}${note}${caption}</figure>`;
  }
  return markdown.replace(/^!\[([^\n]+?)\]\((?:\.\.?\/)?figures\/([a-z-]+\.svg) "Fig\. (\d+) · ([^"\n]+)"\)$/gm,
    (_, alt, file, number, title) => sheet(number, title, alt,
      localDrawing(readFileSync(new URL('../../docs/figures/' + file, import.meta.url), 'utf8'), lang, [escape(title), escape(alt)])))
    .replace(/^```mermaid\n([\s\S]*?)\n```$/gm, (_, body) => {
      const match = /^%% Fig\. (\d+) · (.+)\n%% (.+)\n([\s\S]+)$/.exec(body);
      if (!match) throw new Error('Mermaid figures need a numbered caption and an accessible description.');
      const [, number, title, alt, code] = match;
      return sheet(number, title, alt, diagram(code, title, alt, number), code.startsWith('flowchart TD'));
    });
}
