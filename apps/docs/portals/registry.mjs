import { cassette, gallery } from './edition-art.mjs';
import { demos, nodes } from '../registry/pins.mjs';

const copy = {
  en: {
    strap: 'Public editions',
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
    strap: 'Edizioni pubbliche',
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
    strap: 'Éditions publiques',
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
    strap: 'Ediciones públicas',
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

function creditLinks(t, credits) {
  return credits.map(({ party, role, name }) => {
    const label = ['composer', 'lyricist', 'designer'].includes(role) ? t[role] : role;
    return `<span><a href="?author=${encodeURIComponent(party)}">${html(name || party)}</a> · ${html(label)}</span>`;
  }).join(' ');
}

function editionView(t, lang, pin, entry, replicas, url) {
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
    <div class="registry-detail dt-spread">
      <div><p class="dt-kicker dt-hatched">${profile(t, entry)} · WAV · ${size(lang, pin.bytes)}</p>
      <h1>${html(entry.title)}</h1>
      <h2 class="dt-section-title"><span class="dt-index">01</span>${t.credits}</h2>
      <div class="registry-credits">${entry.editionCredits.length ? creditLinks(t, entry.editionCredits) : t.none}</div>
      ${entry.editionCredits.length ? `<p class="registry-note">${t.note}</p>` : ''}</div>
      ${gallery(pin, lang, url)}
    </div>
    <div class="registry-sections">
      <section><h2 class="dt-section-title"><span class="dt-index">02</span>${t.track}<b>${html(entry.trackCount)}</b></h2>
        ${pin.segmentsPerTrack ? `<p class="registry-note">${t.segments}</p>` : ''}
        <div class="registry-sides">${sides}</div></section>
      <section><h2 class="dt-section-title"><span class="dt-index">03</span>${t.download}</h2><p class="registry-note">${t.choose}</p>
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
  const intro = `<div><p class="dt-kicker dt-hatched">${t.strap}</p><h1>${t.title}</h1><p class="portal-lead">${t.intro}</p><a class="network-history" href="https://dottape.dev/${lang === 'en' ? '' : lang + '/'}nodes/">${{en:'Register a node',it:'Registra un nodo',fr:'Enregistrer un nœud',es:'Registrar un nodo'}[lang]} ↗</a></div>`;
  const message = (text, link) => `<p class="registry-empty">${text} <a href="?">${link}</a></p>`;
  if (!catalog) return intro + message(t.failed, t.retry);
  if (params.has('edition')) {
    const pin = demos.find(d => d.edition === params.get('edition'));
    if (pin && pin.edition === detail?.digest && Array.isArray(detail.tracks)) {
      const replicas = verified(pin, detail, now);
      if (replicas.length) return editionView(t, lang, pin, detail, replicas, url);
    }
    return intro + message(t.missing, t.back);
  }
  const author = params.get('author');
  const query = (params.get('q') ?? author ?? '').trim().slice(0, 256);
  const node = params.get('node') || '';
  const options = nodes.map(n => `<option value="${n.id}"${n.id === node ? ' selected' : ''}>${nodeLabel(n.id)}</option>`).join('');
  const form = `<form class="registry-search" method="get" role="search">
    <label for="query" class="dt-kicker">${t.search}</label>
    <input id="query" type="search" name="q" maxlength="256" value="${html(query)}">
    <select name="node" aria-label="${t.filter}" class="dt-select"><option value="">${t.all}</option>${options}</select>
    <button class="dt-action">${t.find} ↗</button>${query || node ? `<a href="?">${t.reset}</a>` : ''}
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
      <p class="eyebrow"><span aria-hidden="true">${String(demos.indexOf(pin) + 1).padStart(2, '0')}</span>
        ${profile(t, entry)} <span>${size(lang, pin.bytes)}</span></p>
      <div class="registry-visual">${cassette(pin, lang)}</div>
      <h2>${html(entry.title)} <span aria-hidden="true">↗</span></h2>
      <p class="registry-byline">${credits.length ? credits.map(c => html(c.name || c.party)).join(' · ') : t.none}</p>
      <p class="registry-meta"><span>${t.track} · ${html(entry.trackCount)}</span><span>${names.join(' / ')}</span></p>
    </a></li>`);
  }
  return `<div class="dt-spread portal-hero registry-hero">${intro}${form}</div>` + (items.length ? `<ul class="registry-grid">${items.join('')}</ul>` :
    message(query || node ? t.empty : t.unavailable, query || node ? t.reset : t.retry));
}

export const registryCSS = `
.registry-empty{max-width:42em;font-size:1.15rem;line-height:1.45;text-wrap:pretty;margin-top:2rem}
.registry-hero{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.registry-hero h1{font-size:clamp(2.8rem,5.6vw,5.6rem)}
.registry-meta,.registry-links li{display:flex;align-items:center;gap:.8rem;flex-wrap:wrap}
.registry-search{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.75rem}
.registry-search label,.registry-search input,.registry-search a{grid-column:1/-1}
.registry-search :is(input,select){border:var(--plate-rule);background:var(--paper);color:var(--ink);border-radius:0;padding:.65rem .85rem;min-height:var(--field-height);width:100%;min-width:0}
.registry-search label{font-size:.77rem}
.registry-search a{justify-self:end}
.registry-search a,.registry-back,.registry-links a{font-size:.95rem;font-weight:bold}
.registry-grid,.registry-links,.registry-sides ol{list-style:none;padding:0;margin:0}
.registry-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(1rem,3vw,2.4rem);margin-top:2rem}
.registry-item{display:flex;flex-direction:column;height:100%;text-decoration:none;color:var(--ink);overflow-wrap:anywhere}
.registry-visual{display:grid;place-items:center;aspect-ratio:2.28;width:100%}
.registry-item .eyebrow{display:flex;align-items:center;gap:.7em;border-bottom:1px solid var(--ink);padding-bottom:.65rem;margin-bottom:1.35rem;font-size:.73rem;letter-spacing:.035em;font-weight:600;color:var(--ink)}
.registry-item .eyebrow span{color:var(--soft);font-weight:400;flex:none}
.registry-item .eyebrow span:first-child{padding-right:.7em;border-right:1px solid var(--rule)}
.registry-item .eyebrow span:last-child{margin-left:auto}
.registry-item .registry-visual{margin-bottom:1.35rem}
.registry-item h2{margin:0;font-size:clamp(1.5rem,2.5vw,2.1rem);letter-spacing:-.05em;line-height:1.12}
.registry-item h2{display:flex;justify-content:space-between;gap:.5rem}
.registry-item h2 span{font-weight:400;color:var(--accent)}
.registry-item:is(:hover,:focus-visible) h2{text-decoration:underline;text-underline-offset:.15em}
.registry-byline,.registry-note,.registry-links small,.registry-sides small{color:var(--soft);line-height:1.5}
.registry-byline{margin:.65rem 0 1.75rem}
.registry-meta,.registry-links li{border-top:1px solid var(--divider);justify-content:space-between;padding:1rem 0}
.registry-meta{font-family:var(--mono);font-size:.8rem;margin:auto 0 0;gap:.5rem}
.registry-detail,.registry-sections{margin-top:2rem;overflow-wrap:anywhere}
.registry-sections{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--column-gap)}
.registry-detail{align-items:center}
.registry-detail h1{font-size:clamp(2.4rem,5vw,4.7rem);margin:.5rem 0 2rem;line-height:1.02}
.registry-sides h3{font-size:1.25rem;letter-spacing:-.03em}
.registry-credits,.registry-sides small{display:flex;gap:.4rem 1rem;flex-wrap:wrap;margin:.65rem 0}
.registry-note{font-size:.98rem;margin:.75rem 0 1.4rem}
.registry-sections{margin-top:var(--block-space)}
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
  .registry-detail,.registry-sections,.registry-hero{grid-template-columns:minmax(0,1fr)}
  .registry-detail .registry-visual{max-width:32rem}
}
@media(max-width:610px){
  .registry-grid{grid-template-columns:minmax(0,1fr);gap:2rem}
}
`;
