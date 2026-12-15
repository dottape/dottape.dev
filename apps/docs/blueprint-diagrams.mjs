// Keep the diagram engine's routes, translated labels and metadata intact.
// The keyed references follow reading order, independent of Mermaid declaration order.
const panel = /<g class="(?:node|actor)" data-id="([^"]+)"[^>]*>\s*<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"[^>]*\/>/g;
const index = n => String(n).padStart(2, '0');

function instrument(figure, id) {
  // These are discrete readings of the published examples, not proportional scales.
  if (figure === '22' && (id === 'a' || id === 'b')) {
    const stop = id === 'a' ? 23 : 29;
    return `<path d="M0 5H31M0 2v3M5 3v2M10 3v2M15 3v2M20 3v2M23 0v9"/>
      <path d="M0 5H${stop}" stroke-width="1.6"/><circle cx="${stop}" cy="5" r="1.6" fill="var(--fg)"/>`;
  }
  if (figure === '37' || (figure === '35' && id === 'focus')) {
    // Segment boundaries indicate block identity, not byte length.
    const filled = figure === '35' ? [0,1] : { a:[0,1,2], b:[0], c:[1], focus:[2] }[id];
    if (!filled) return '';
    return [0,1,2].map(n => `<rect x="${n * 11}" y="1" width="9" height="7"
      fill="${filled.includes(n) ? 'url(#section-hatch)' : 'none'}"/>`).join('');
  }
  if (figure === '41') {
    if (id === 'd' || id === 'c') return '<path d="M10 0h8l3 3v6H10ZM18 0v3h3M3 4v5h4M0 6l3 3 3-3"/>';
    const count = { a:2, b:1, focus:3 }[id];
    if (!count) return '';
    return Array.from({ length: count }, (_, n) =>
      `<path d="M${n * 11} 1v7l6 -3.5Z" fill="var(--fg)"/>`).join('');
  }
  return '';
}

export function blueprint(svg, figure) {
  const nodes = [...svg.matchAll(panel)]
    .map(([,id,x,y]) => ({id,x:Number(x),y:Number(y)}))
    .sort((a,b) => a.y - b.y || a.x - b.x);
  const terminals = new Set();
  for (const [,x,y] of svg.matchAll(/<polyline class="edge" [^>]*points="([\d.]+),([\d.]+)/g)) {
    terminals.add(`<circle cx="${x}" cy="${y}" r="2" fill="var(--bg)" stroke="var(--fg)" stroke-width=".8"/>`);
  }

  return svg.replace('<defs>', `<defs>
    <pattern id="section-hatch" width="3" height="3" patternUnits="userSpaceOnUse">
      <path d="M-1 1L1 -1M0 3L3 0M2 4L4 2" stroke="var(--fg)" stroke-width=".55"/>
    </pattern>`)
    .replace(panel, (start,id,x,y,width) => {
      const reading = instrument(figure, id);
      const ref = index(1 + nodes.findIndex(node => node.id === id));
      const focus = id === 'focus';
      const inset = Number(width) - 5;
      const mark = reading ? `<g class="reading" transform="translate(${inset - 31} 2)">${reading}</g>` :
        focus ? `<path fill="url(#section-hatch)" stroke="none" d="M23 3H${inset}v7H23Z"/>` :
        `<path d="M23 6.5H${inset - 4}" stroke-width=".4"/><circle cx="${inset - 2}" cy="6.5" r="1.65"/>`;
      return `${start}
        <g aria-hidden="true" transform="translate(${x} ${y})" fill="none" stroke="var(--fg)" stroke-width=".7">
          <text class="reference" x="5" y="9.5" stroke="none" fill="var(--fg)">${ref}</text>
          ${mark}
        </g>`;
    })
    .replace('</svg>', `<g aria-hidden="true">${[...terminals].join('')}</g></svg>`);
}
