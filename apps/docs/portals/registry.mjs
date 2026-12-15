import { demos, nodes } from '../registry/pins.mjs';

const copy = {
  en: {
    title: 'Tape catalog', intro: 'Explore public editions, read the credits and choose where to download your copy.',
    search: 'Title, credit, author ID or node', filter: 'Download node', all: 'All nodes', find: 'Search', reset: 'Clear filters',
    empty: 'No editions match these filters.', unavailable: 'No editions are available right now.',
    failed: 'The catalog is temporarily unavailable.', retry: 'Try again', missing: 'This edition is currently unavailable.',
    back: 'All editions', base: 'Audio edition', illustrated: 'Illustrated edition', track: 'Tracks', side: 'Side',
    credits: 'Edition credits', none: 'No structured credits in this edition.',
    note: 'Names and IDs come from this edition. An ID alone does not verify an artist’s identity.',
    download: 'Download .tape', choose: 'Choose a node. Each offers the same file.', check: 'File checked',
    hash: 'Compare the SHA-256 of your download with the file hash below.', file: 'File', edition: 'Edition',
    composer: 'Music', lyricist: 'Lyrics', designer: 'Design', segments: 'Each movement combines 40 audio segments.',
  },
  it: {
    title: 'Catalogo cassette', intro: 'Esplora le edizioni pubbliche, leggi i crediti e scegli da dove scaricare la tua copia.',
    search: 'Titolo, credito, ID autore o nodo', filter: 'Nodo di download', all: 'Tutti i nodi', find: 'Cerca', reset: 'Azzera filtri',
    empty: 'Nessuna edizione corrisponde ai filtri.', unavailable: 'Al momento non ci sono edizioni disponibili.',
    failed: 'Il catalogo è temporaneamente non disponibile.', retry: 'Riprova', missing: 'Questa edizione al momento non è disponibile.',
    back: 'Tutte le edizioni', base: 'Edizione audio', illustrated: 'Edizione illustrata', track: 'Tracce', side: 'Lato',
    credits: 'Crediti dell’edizione', none: 'Questa edizione non contiene crediti strutturati.',
    note: 'Nomi e ID provengono da questa edizione. Il solo ID non verifica l’identità di un artista.',
    download: 'Scarica .tape', choose: 'Scegli un nodo. Il file è identico su ogni nodo.', check: 'File verificato',
    hash: 'Confronta lo SHA-256 del file scaricato con l’impronta del file qui sotto.', file: 'File', edition: 'Edizione',
    composer: 'Musica', lyricist: 'Testo', designer: 'Grafica', segments: 'Ogni movimento riunisce 40 segmenti audio.',
  },
  fr: {
    title: 'Catalogue des cassettes', intro: 'Découvrez les éditions publiques, consultez les crédits et choisissez où télécharger votre exemplaire.',
    search: 'Titre, crédit, ID d’auteur ou nœud', filter: 'Nœud de téléchargement', all: 'Tous les nœuds', find: 'Rechercher', reset: 'Effacer les filtres',
    empty: 'Aucune édition ne correspond à ces filtres.', unavailable: 'Aucune édition disponible pour le moment.',
    failed: 'Le catalogue est temporairement indisponible.', retry: 'Réessayer', missing: 'Cette édition est indisponible pour le moment.',
    back: 'Toutes les éditions', base: 'Édition audio', illustrated: 'Édition illustrée', track: 'Pistes', side: 'Face',
    credits: 'Crédits de l’édition', none: 'Cette édition ne contient aucun crédit structuré.',
    note: 'Les noms et les identifiants proviennent de cette édition. Un identifiant seul ne confirme pas l’identité d’un artiste.',
    download: 'Télécharger le .tape', choose: 'Choisissez un nœud. Le fichier est identique sur chaque nœud.', check: 'Fichier vérifié',
    hash: 'Comparez le SHA-256 de votre téléchargement à l’empreinte du fichier ci-dessous.', file: 'Fichier', edition: 'Édition',
    composer: 'Musique', lyricist: 'Paroles', designer: 'Graphisme', segments: 'Chaque mouvement réunit 40 segments audio.',
  },
  es: {
    title: 'Catálogo de casetes', intro: 'Explora las ediciones públicas, consulta los créditos y elige dónde descargar tu copia.',
    search: 'Título, crédito, ID de autor o nodo', filter: 'Nodo de descarga', all: 'Todos los nodos', find: 'Buscar', reset: 'Borrar filtros',
    empty: 'Ninguna edición coincide con estos filtros.', unavailable: 'No hay ediciones disponibles por el momento.',
    failed: 'El catálogo no está disponible temporalmente.', retry: 'Reintentar', missing: 'Esta edición no está disponible por el momento.',
    back: 'Todas las ediciones', base: 'Edición de audio', illustrated: 'Edición ilustrada', track: 'Pistas', side: 'Cara',
    credits: 'Créditos de la edición', none: 'Esta edición no contiene créditos estructurados.',
    note: 'Los nombres e identificadores proceden de esta edición. Un identificador por sí solo no verifica la identidad de un artista.',
    download: 'Descargar .tape', choose: 'Elige un nodo. Todos ofrecen el mismo archivo.', check: 'Archivo verificado',
    hash: 'Compara el SHA-256 de tu descarga con la huella del archivo que aparece debajo.', file: 'Archivo', edition: 'Edición',
    composer: 'Música', lyricist: 'Letra', designer: 'Diseño', segments: 'Cada movimiento reúne 40 segmentos de audio.',
  },
};

const html = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const nodeLabel = id => id === 'dottape' ? 'DotTape' : 'Unstream';
const profile = (t, entry) => entry.profile === 'illustrated' ? t.illustrated : t.base;
const size = (lang, bytes) => new Intl.NumberFormat(lang, {
  style: 'unit', unit: bytes >= 1e6 ? 'megabyte' : 'kilobyte', maximumFractionDigits: 2,
}).format(bytes / (bytes >= 1e6 ? 1e6 : 1e3));

// Three original paper labels. The center window and hubs share the same shell.
function cassette(pin) {
  const train = !!pin.segmentsPerTrack;
  const night = !train && pin.profile === 'illustrated';
  const ink = '#172831', ivory = '#fff6db', red = '#ed5428';
  const sky = train ? '#f8aa72' : night ? '#24495d' : '#f9e9bf';
  const sea = train ? '#338286' : night ? '#497e88' : '#38879a';
  const scene = train
    ? `<circle cx="238" cy="50" r="20" fill="${ivory}"/>
      <path d="M22 72L70 46L125 69L178 52L220 71L276 43L298 59V90H22Z" fill="${sea}"/>
      <path d="M22 76H298V84H22Z" fill="${ink}"/>
      <path d="M44 76V52H182Q193 52 208 76Z" fill="${ivory}"/>
      <path d="M44 71H203" stroke="${red}" stroke-width="4"/>
      <path d="M49 61H188" stroke="${ink}" stroke-width="7" stroke-dasharray="11 4"/>`
    : `<circle cx="94" cy="54" r="18" fill="${night ? ivory : red}"/>
      <path d="M22 71H298V92H22Z" fill="${sea}"/>
      <path d="M165 78L199 61L235 64L298 76V90H165Z" fill="${ink}"/>
      <path d="M205 66L209 39H219L223 66Z" fill="${ivory}"/>
      <path d="M206 56L221 51M205 40H223" stroke="${red}" stroke-width="5"/>
      <path d="M206 38V31L214 25L222 31V38Z" fill="${ink}"/>
      <path d="M210 34L124 48L139 34Z" fill="${ivory}" opacity=".72"/>
      <path d="M135 57l6 3 6-4m6-11 5 3 6-3" stroke="${night ? ivory : ink}" fill="none" stroke-width="2"/>`;
  const hubs = [92, 228].map(x => `<g transform="translate(${x} 104)">
    <circle r="23" fill="${ink}" stroke="${ivory}"/><circle r="17" fill="${ivory}"/>
    <circle r="11" fill="${ink}" stroke="${ink}" stroke-width="5" stroke-dasharray="6 5.52"/></g>`).join('');
  return `<svg class="registry-cassette" viewBox="0 0 320 198" aria-hidden="true">
    <rect x="2" y="2" width="316" height="194" rx="14" fill="${night ? ink : train ? '#fac5a2' : '#eadfc6'}" stroke="${ink}" stroke-width="3"/>
    <rect x="18" y="17" width="284" height="134" rx="6" fill="${ivory}"/>
    <path d="M22 21H298V143H22Z" fill="${sky}"/>${scene}
    <path d="M22 79H298V147H22Z" fill="${sea}"/>
    <path d="M22 86H298M22 94H298M22 102H298M22 110H298M22 118H298M22 126H298M22 134H298M22 142H298" stroke="${ivory}" opacity=".6" stroke-width="2" stroke-dasharray="30 7 11 4 54 3"/>
    <rect x="59" y="76" width="202" height="56" rx="28" fill="${ink}" stroke="${ivory}" stroke-width="2"/>
    <rect x="124" y="92" width="72" height="24" rx="3" fill="${sky}"/>
    <path d="M124 92H144Q150 104 144 116H124ZM196 92H184Q179 104 184 116H196Z" fill="#573e34"/>
    <path d="M150 104H179" stroke="${ink}" stroke-width="5" stroke-dasharray="1 4"/>${hubs}
    <path d="M58 194L70 159H250L262 194Z" stroke="${ink}" stroke-width="2" fill="${night ? '#365562' : ivory}"/>
    <path d="M106 179H121M199 179H214" stroke="${ink}" stroke-width="9"/>
    <g fill="${ink}"><circle cx="83" cy="184" r="6"/><circle cx="237" cy="184" r="6"/></g>
    <g fill="#9e9c92" stroke="${ink}">${[[12,12],[308,12],[12,186],[308,186],[160,166]].map(([x,y]) =>
      `<circle cx="${x}" cy="${y}" r="4"/><path d="M${x-2} ${y-2}l4 4"/>`).join('')}</g></svg>`;
}

function creditLinks(t, credits) {
  return credits.map(({ party, role, name }) => {
    const label = ['composer', 'lyricist', 'designer'].includes(role) ? t[role] : role;
    return `<span><a href="?author=${encodeURIComponent(party)}">${html(name || party)}</a> · ${html(label)}</span>`;
  }).join(' ');
}

function editionView(t, lang, pin, entry, replicas) {
  const links = replicas.map(({ node, url, checkedAt }) => {
    const date = new Date(checkedAt);
    const time = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(date);
    return `<li><div><strong>${nodeLabel(node)}</strong>
      <small>${t.check} · <time datetime="${date.toISOString()}">${html(time)} UTC</time></small></div>
      <a href="${html(url)}" download rel="noreferrer">${t.download} ↓</a></li>`;
  }).join('');
  const sides = ['A', 'B'].map(side => {
    const tracks = entry.tracks.filter(track => track.side === side).map(track => {
      // The registry has already grouped the score. Keep segment credits on their source occurrences.
      const segments = (track.segments ?? []).filter(s => s.credits?.length)
        .map(s => `<small>#${html(s.position)} · ${creditLinks(t, s.credits)}</small>`).join('');
      return `<li><span class="registry-number">${side}${html(String(track.position).padStart(2, '0'))}</span>
        <div>${html(track.title)}${track.credits?.length ? `<small>${creditLinks(t, track.credits)}</small>` : ''}${segments}</div></li>`;
    }).join('');
    return `<section><h3>${t.side} ${side}</h3><ol>${tracks}</ol></section>`;
  }).join('');
  return `<a class="registry-back" href="?">← ${t.back}</a>
    <div class="registry-detail">
      <div class="registry-visual">${cassette(pin)}</div>
      <div><p class="eyebrow">${profile(t, entry)} · WAV · ${size(lang, pin.bytes)}</p>
      <h1>${html(entry.title)}</h1>
      <h2>${t.credits}</h2>
      <div class="registry-credits">${entry.editionCredits.length ? creditLinks(t, entry.editionCredits) : t.none}</div>
      ${entry.editionCredits.length ? `<p class="registry-note">${t.note}</p>` : ''}</div>
    </div>
    <div class="registry-sections">
      <section><h2>${t.track} · ${html(entry.trackCount)}</h2>
        ${pin.segmentsPerTrack ? `<p class="registry-note">${t.segments}</p>` : ''}
        <div class="registry-sides">${sides}</div></section>
      <section><h2>${t.download}</h2><p class="registry-note">${t.choose}</p>
        <ul class="registry-links">${links}</ul>
        <p class="registry-note">${t.hash}</p>
        <dl class="registry-hash"><dt>${t.file} · SHA-256</dt><dd><code>${pin.archive}</code></dd>
        <dt>${t.edition} · SHA-256</dt><dd><code>${pin.edition}</code></dd></dl>
      </section>
    </div>`;
}

function verified(pin, entry, now) {
  return entry.replicas.filter(r => {
    const node = nodes.find(n => n.id === r.node);
    return node && r.archive === pin.archive && r.bytes === pin.bytes && r.codec === 'wav' &&
      r.url === node.origin + '/tapes/' + pin.archive + '.tape' &&
      Number.isSafeInteger(r.checkedAt) && r.checkedAt <= now && now - r.checkedAt < 7200000;
  });
}

export function renderRegistry({ lang, catalog, url, detail, now = Date.now() }) {
  const t = copy[lang];
  const params = url.searchParams;
  const intro = `<h1>${t.title}</h1><p class="registry-intro">${t.intro}</p>`;
  const message = (text, link) => `<p class="registry-empty">${text} <a href="?">${link}</a></p>`;
  if (!catalog) return intro + message(t.failed, t.retry);
  if (params.has('edition')) {
    const pin = demos.find(d => d.edition === params.get('edition'));
    if (pin && pin.edition === detail?.digest && Array.isArray(detail.tracks)) {
      const replicas = verified(pin, detail, now);
      if (replicas.length) return editionView(t, lang, pin, detail, replicas);
    }
    return intro + message(t.missing, t.back);
  }
  const author = params.get('author');
  const query = (params.get('q') ?? author ?? '').trim().slice(0, 256);
  const node = params.get('node') || '';
  const options = nodes.map(n => `<option value="${n.id}"${n.id === node ? ' selected' : ''}>${nodeLabel(n.id)}</option>`).join('');
  const form = `<form class="registry-search" method="get" role="search">
    <input type="search" name="q" maxlength="256" aria-label="${t.search}" placeholder="${t.search}" value="${html(query)}">
    <select name="node" aria-label="${t.filter}"><option value="">${t.all}</option>${options}</select>
    <button>${t.find} ↗</button>${query || node ? `<a href="?">${t.reset}</a>` : ''}
  </form>`;
  const fold = value => String(value).normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase(lang);
  const words = fold(query).split(/\s+/);
  const items = [];
  for (const entry of catalog.editions) {
    const pin = demos.find(d => d.edition === entry.digest);
    if (!pin) continue;
    const replicas = verified(pin, entry, now);
    if (!replicas.some(r => !node || r.node === node)) continue;
    const names = replicas.map(r => nodeLabel(r.node));
    const credits = entry.editionCredits;
    const search = fold([entry.title, entry.digest, profile(t, entry), ...names,
      ...credits.flatMap(c => [c.party, c.name, c.profile, c.role])].join(' '));
    if (author ? !credits.some(c => c.party === author || c.profile === author) :
      !words.every(word => search.includes(word))) continue;
    items.push(`<li><a class="registry-item" href="?edition=${pin.edition}">
      <div class="registry-visual">${cassette(pin)}</div>
      <p class="eyebrow">${profile(t, entry)} · ${size(lang, pin.bytes)}</p>
      <h2>${html(entry.title)} <span aria-hidden="true">↗</span></h2>
      <p class="registry-byline">${credits.length ? credits.map(c => html(c.name || c.party)).join(' · ') : t.none}</p>
      <p class="registry-meta"><span>${t.track} · ${html(entry.trackCount)}</span><span>${names.join(' / ')}</span></p>
    </a></li>`);
  }
  return intro + form + (items.length ? `<ul class="registry-grid">${items.join('')}</ul>` :
    message(query || node ? t.empty : t.unavailable, query || node ? t.reset : t.retry));
}

export const registryCSS = `
.registry-intro,.registry-empty{max-width:42em;font-size:clamp(1.05rem,2vw,1.3rem);line-height:1.45;text-wrap:pretty}
.registry-search,.registry-meta,.registry-links li{display:flex;align-items:center;gap:.8rem;flex-wrap:wrap}
.registry-search{margin:2.5rem 0 0;padding:1.25rem 0;border-block:1px solid var(--ink)}
.registry-search :is(input,select,button){border:1px solid var(--ink);background:var(--paper);color:var(--ink);font:inherit;border-radius:0;padding:.75rem 1rem;min-height:3rem;min-width:0}
.registry-search input{flex:1 1 16rem}
.registry-search input::placeholder{color:var(--soft);opacity:1}
.registry-search button{font-weight:bold;background:var(--ink);color:var(--paper);cursor:pointer}
.registry-search button:hover{background:var(--accent);border-color:var(--accent)}
.registry-search a,.registry-back,.registry-links a{font-size:.95rem;font-weight:bold}
.registry-grid,.registry-links,.registry-sides ol{list-style:none;padding:0;margin:0}
.registry-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(1rem,3vw,2.4rem);margin-top:2rem}
.registry-item{display:flex;flex-direction:column;height:100%;text-decoration:none;color:var(--ink);overflow-wrap:anywhere}
.registry-visual{display:grid;place-items:center;aspect-ratio:1.31;background:var(--subtle);border:1px solid var(--divider);width:100%;position:relative}
.registry-visual:before,.registry-visual:after{content:'';position:absolute;inset:10px auto auto 10px;width:9px;height:9px;border-left:1px solid var(--soft);border-top:1px solid var(--soft)}
.registry-visual:after{inset:auto 10px 10px auto;transform:rotate(180deg)}
.registry-cassette{display:block;width:82%;height:auto;transform:rotate(-5deg)}
.registry-grid li:nth-child(2) .registry-cassette{transform:rotate(4deg)}
.registry-grid li:nth-child(3) .registry-cassette{transform:rotate(-2deg)}
.registry-item .eyebrow{margin:1.5rem 0 .45rem}
.registry-item h2,.registry-sections h2,.registry-detail h2{margin:0;font-size:clamp(1.5rem,2.5vw,2.1rem);letter-spacing:-.05em;line-height:1.12}
.registry-item h2{display:flex;justify-content:space-between;gap:.5rem}
.registry-item h2 span{font-weight:400;color:var(--accent)}
.registry-item:is(:hover,:focus-visible) h2{text-decoration:underline;text-underline-offset:.15em}
.registry-item:is(:hover,:focus-visible) .registry-visual{border-color:var(--ink)}
.registry-byline,.registry-note,.registry-links small,.registry-sides small{color:var(--soft);line-height:1.5}
.registry-byline{margin:.65rem 0 1.75rem}
.registry-meta,.registry-links li{border-top:1px solid var(--divider);justify-content:space-between;padding:1rem 0}
.registry-meta{font-family:var(--mono);font-size:.8rem;margin:auto 0 0;gap:.5rem}
.registry-detail,.registry-sections{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:clamp(2rem,6vw,5rem);margin:2rem 0 0;overflow-wrap:anywhere}
.registry-detail{align-items:center}
.registry-detail h1{font-size:clamp(2.4rem,5vw,4.7rem);margin:.5rem 0 2rem;line-height:1.02}
.registry-detail h2,.registry-sides h3{font-size:1.25rem;letter-spacing:-.03em}
.registry-credits,.registry-sides small{display:flex;gap:.4rem 1rem;flex-wrap:wrap;margin:.65rem 0}
.registry-note{font-size:.98rem;margin:.75rem 0 1.4rem}
.registry-sections{border-top:1px solid var(--ink);padding-top:2rem;margin-top:3rem}
.registry-sides h3{margin:1.5rem 0 .6rem}
.registry-sides li{display:flex;gap:1rem;padding:.7rem 0;border-top:1px solid var(--divider);align-items:baseline}
.registry-number,.registry-hash code,.registry-hash dt{font-family:var(--mono);font-size:.85rem}
.registry-number{color:var(--soft);flex:none}
.registry-links small{display:block;margin-top:.25rem}
.registry-links a{padding:.75rem 0;text-underline-offset:.2em}
.registry-hash dd{margin:.3rem 0 1rem;line-height:1.4}
.registry-hash dt{font-weight:bold}
.registry-hash code{user-select:all;white-space:normal;overflow-wrap:anywhere}
@media(max-width:900px){
  .registry-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .registry-detail,.registry-sections{grid-template-columns:minmax(0,1fr)}
  .registry-detail .registry-visual{max-width:32rem}
}
@media(max-width:610px){
  .registry-grid{grid-template-columns:minmax(0,1fr);gap:2rem}
  .registry-search input{flex-basis:100%}
  .registry-search select{flex:1 1 auto}
  .registry-search a{flex-basis:100%}
}
`;
