import { openMetrics } from '../analytics.mjs';

const labels = {
  en: {
    active: 'Weekly reporting active', pending: 'Only plays of public tapes with consent count. No figures have been published yet.',
    closes: 'Week closes', minimum: 'Minimum plays per row', show: 'See how it works', back: 'Back to public data',
    demo: 'Playback reporting is opt-in. All names and counts below are fictional.',
    title: 'Weekly plays', author: 'Authors', edition: 'Editions', track: 'Tracks', plays: 'Plays',
    views: 'Select a report', previous: 'Earlier week', next: 'Later week', week: 'Week',
    example: 'Illustrative data', off: 'Reporting is off. All names and counts below are fictional.',
    published: 'Published data', expired: 'This report has expired.', unavailable: 'Report unavailable.',
    empty: 'No rows published for this view.', method: 'What counts as a play?', exports: 'Public exports',
    opt: 'Play counts are off by default. Opt in through Unstream settings for the current tape. A local file must match an approved public demo byte for byte.',
    counting: 'One play per track after 30 seconds of playback, or 90% for tracks under 30 seconds. Downloads and retries never count.',
    threshold: 'Only closed UTC weeks appear. Rows below 20 are withheld. Published figures are rounded down to tens.',
    downloads: 'Downloads', downloadTitle: 'Weekly downloads', downloadMinimum: 'Minimum downloads per row',
    downloadPending: 'No downloads published yet.', downloadMethod: 'What counts as a download?',
    downloadCounting: 'This count is independent of the player setting. API probes, HEAD requests and byte ranges are excluded.',
    by: {
      downloads: 'Each node counts complete deliveries of a public .tape file by edition. A download never counts as a play.',
      author: 'Each credited author counts once per play, even with multiple roles. Coauthors share plays, so these rows overlap.',
      edition: 'Each edition counts plays of its tracks. The figures do not measure unique listeners or complete tape plays.',
      track: 'A track is identified by its edition, side and position. The same song can appear more than once.',
    },
  },
  it: {
    active: 'Conteggio attivo', pending: 'Contano solo gli ascolti di cassette pubbliche con il consenso di chi ascolta. Non ci sono ancora dati pubblicati.',
    closes: 'Chiusura della settimana', minimum: 'Ascolti minimi per riga', show: 'Scopri come funziona', back: 'Torna ai dati pubblici',
    demo: 'La partecipazione è facoltativa. Tutti i nomi e i numeri qui sotto sono inventati.',
    title: 'Ascolti settimanali', author: 'Autori', edition: 'Edizioni', track: 'Brani', plays: 'Ascolti',
    views: 'Scegli un report', previous: 'Settimana precedente', next: 'Settimana successiva', week: 'Settimana',
    example: 'Dati di esempio', off: 'La raccolta è disattivata. Tutti i nomi e i numeri qui sotto sono inventati.',
    published: 'Dati pubblicati', expired: 'Il report è scaduto.', unavailable: 'Report non disponibile.',
    empty: 'Nessun dato pubblicato per questa vista.', method: 'Quando si conta un ascolto?', exports: 'Esportazioni pubbliche',
    opt: 'Il conteggio è facoltativo e parte disattivato. Puoi attivarlo per la cassetta corrente nelle impostazioni di Unstream. Un file locale deve essere identico, byte per byte, a una demo pubblica autorizzata.',
    counting: 'Ogni riproduzione conta una volta dopo 30 secondi, oppure al 90% per i brani più brevi di 30 secondi. Download e tentativi ripetuti sono esclusi.',
    threshold: 'Si mostrano solo settimane concluse in UTC. Le righe con meno di 20 eventi vengono omesse. Le cifre pubblicate sono arrotondate alla decina inferiore.',
    downloads: 'Download', downloadTitle: 'Download settimanali', downloadMinimum: 'Download minimi per riga',
    downloadPending: 'Non ci sono ancora dati pubblicati sui download.', downloadMethod: 'Quando si conta un download?',
    downloadCounting: 'Il conteggio è indipendente dalle impostazioni del lettore. Sono esclusi i controlli API, le richieste HEAD e gli intervalli di byte.',
    by: {
      downloads: 'Ogni nodo conta le consegne complete dei file .tape pubblici per edizione. Un download non vale mai come ascolto.',
      author: 'Ogni autore conta una volta per ascolto, anche con più ruoli. I coautori condividono gli stessi ascolti, quindi le righe non si sommano.',
      edition: 'Ogni edizione somma gli ascolti dei suoi brani. Le cifre non indicano persone uniche o cassette ascoltate per intero.',
      track: 'Edizione, lato e posizione identificano un brano. La stessa canzone può comparire più volte.',
    },
  },
  fr: {
    active: 'Comptage actif', pending: 'Seules les écoutes de cassettes publiques avec accord de la personne qui écoute comptent. Aucun chiffre n’a encore été publié.',
    closes: 'Clôture de la semaine', minimum: 'Écoutes minimum par ligne', show: 'Voir un exemple', back: 'Retour aux données publiques',
    demo: 'La participation est facultative. Tous les noms et chiffres ci-dessous sont fictifs.',
    title: 'Écoutes par semaine', author: 'Auteurs', edition: 'Éditions', track: 'Titres', plays: 'Écoutes',
    views: 'Choisir un rapport', previous: 'Semaine précédente', next: 'Semaine suivante', week: 'Semaine',
    example: 'Exemple fictif', off: 'La collecte est désactivée. Tous les noms et chiffres ci-dessous sont fictifs.',
    published: 'Données publiées', expired: 'Ce rapport a expiré.', unavailable: 'Rapport indisponible.',
    empty: 'Aucune donnée publiée pour cette vue.', method: 'Quand compter une écoute ?', exports: 'Exports publics',
    opt: 'Le comptage est désactivé par défaut. Activez-le pour la cassette en cours dans les réglages d’Unstream. Un fichier local doit correspondre octet par octet à une démo publique autorisée.',
    counting: 'Chaque lecture compte une fois après 30 secondes, ou à 90 % pour les titres de moins de 30 secondes. Les téléchargements et les nouvelles tentatives sont exclus.',
    threshold: 'Seules les semaines terminées en UTC apparaissent. Les lignes de moins de 20 événements sont masquées. Les chiffres publiés sont arrondis à la dizaine inférieure.',
    downloads: 'Téléchargements', downloadTitle: 'Téléchargements par semaine', downloadMinimum: 'Téléchargements minimum par ligne',
    downloadPending: 'Aucun chiffre publié pour les téléchargements.', downloadMethod: 'Quand compter un téléchargement ?',
    downloadCounting: 'Ce comptage est indépendant des réglages du lecteur. Les sondes API, requêtes HEAD et plages d’octets sont exclues.',
    by: {
      downloads: 'Chaque nœud compte les transferts complets de fichiers .tape publics par édition. Un téléchargement ne compte jamais comme une écoute.',
      author: 'Chaque auteur compte une fois par écoute, même avec plusieurs rôles. Les coauteurs partagent les mêmes écoutes, donc les lignes ne s’additionnent pas.',
      edition: 'Chaque édition cumule les écoutes de ses titres. Ces chiffres ne mesurent ni les personnes distinctes ni les cassettes écoutées en entier.',
      track: 'L’édition, la face et la position identifient chaque titre. La même chanson peut figurer plusieurs fois.',
    },
  },
  es: {
    active: 'Recuento activo', pending: 'Solo cuentan las escuchas de casetes públicos con el consentimiento del oyente. Aún no se han publicado cifras.',
    closes: 'Cierre de la semana', minimum: 'Escuchas mínimas por fila', show: 'Descubre cómo funciona', back: 'Volver a los datos públicos',
    demo: 'La participación es voluntaria. Todos los nombres y cifras son ficticios.',
    title: 'Escuchas semanales', author: 'Autores', edition: 'Ediciones', track: 'Temas', plays: 'Escuchas',
    views: 'Selecciona un informe', previous: 'Semana anterior', next: 'Semana siguiente', week: 'Semana',
    example: 'Datos de ejemplo', off: 'La recopilación está desactivada. Todos los nombres y cifras que aparecen abajo son ficticios.',
    published: 'Datos publicados', expired: 'El informe ha caducado.', unavailable: 'Informe no disponible.',
    empty: 'No hay datos publicados para esta vista.', method: '¿Cuándo se cuenta una escucha?', exports: 'Exportaciones públicas',
    opt: 'El recuento está desactivado por defecto. Puedes activarlo para el casete actual en los ajustes de Unstream. El archivo local debe coincidir byte por byte con una demo pública autorizada.',
    counting: 'Cada reproducción cuenta una vez tras 30 segundos, o al 90 % para temas de menos de 30 segundos. Se excluyen descargas y reintentos.',
    threshold: 'Solo se muestran semanas cerradas en UTC. Se omiten las filas con menos de 20 eventos. Las cifras se redondean hacia abajo a la decena más cercana.',
    downloads: 'Descargas', downloadTitle: 'Descargas semanales', downloadMinimum: 'Descargas mínimas por fila',
    downloadPending: 'Todavía no se han publicado cifras de descargas.', downloadMethod: '¿Cuándo se cuenta una descarga?',
    downloadCounting: 'El recuento es independiente de los ajustes del reproductor. Se excluyen las comprobaciones de API, las solicitudes HEAD y los intervalos de bytes.',
    by: {
      downloads: 'Cada nodo cuenta las entregas completas de archivos .tape públicos por edición. Una descarga nunca cuenta como escucha.',
      author: 'Cada autor cuenta una vez por escucha aunque tenga varios roles. Los coautores comparten escuchas, por lo que las filas no se suman.',
      edition: 'Cada edición suma las escuchas de sus temas. Las cifras no indican personas únicas ni casetes escuchados en su totalidad.',
      track: 'La edición, la cara y la posición identifican cada tema. La misma canción puede aparecer varias veces.',
    },
  },
};

const weekMs = 7 * 86400000;
const kinds = ['author', 'edition', 'track', 'downloads'];
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

// Fictional tracks are the single source for all three views. Nothing here enters the public API.
const examples = [
  ['Soft Relay', 'Window Seat', 'A1', ['Studio 04', 'Unit 73'], [1180, 1300, 1420, 1260, 1480, 1640]],
  ['Soft Relay', 'After the Signal', 'B1', ['Studio 04'], [760, 940, 880, 810, 950, 1110]],
  ['Glass Tracks', 'Passenger', 'A1', ['Unit 73'], [1620, 1340, 1190, 1440, 1120, 990]],
  ['Glass Tracks', 'Street Lights', 'B1', ['Room 18'], [810, 680, 720, 780, 860, 680]],
  ['Under the Antenna', 'Northbound', 'A1', ['Room 18'], [360, 530, 490, 530, 650, 860]],
  ['Under the Antenna', 'Night Ferry', 'B1', ['Channel 06'], [320, 420, 510, 470, 560, 490]],
  ['Paper Orbit', 'Echo Map', 'A1', ['Reel 81'], [190, 310, 260, 440, 470, 360]],
  ['Paper Orbit', 'Corners', 'B1', ['Channel 06'], [180, 260, 210, 230, 160, 280]],
];

const sampleDownloads = [
  ['Soft Relay', [140, 180, 160, 170, 190, 210]],
  ['Glass Tracks', [180, 170, 130, 100, 150, 140]],
  ['Under the Antenna', [60, 110, 80, 90, 110, 120]],
  ['Paper Orbit', [50, 60, 90, 60, 70, 50]],
];

function exampleRows(view, index) {
  if (view === 'downloads') return sampleDownloads.map(([name, values]) => ({ name, count: values[index] }));
  const rows = new Map();
  for (const [edition, title, slot, authors, plays] of examples) {
    const names = view === 'author' ? authors : [view === 'edition' ? edition : title];
    for (const name of names) {
      rows.set(name, { name, detail: view === 'track' ? edition + ' · ' + slot : '',
        count: (rows.get(name)?.count ?? 0) + plays[index] });
    }
  }
  return [...rows.values()];
}

function publishedRows(catalog, rows, view, week) {
  const names = new Map();
  for (const edition of catalog?.editions ?? []) {
    if (view === 'edition') names.set(edition.digest, { name: edition.title });
    for (const track of edition.tracks ?? []) {
      if (view === 'track') names.set([edition.digest, track.side, track.position].join('/'),
        { name: track.title, detail: edition.title + ' · ' + track.side + track.position });
      if (view === 'author') for (const credit of track.credits ?? []) {
        if (credit.profile && credit.name) names.set(credit.profile, { name: credit.name });
      }
    }
  }
  return rows.filter(row => row.kind === view && row.week === week)
    .map(({ id, listens }) => ({ ...(names.get(id) ?? { name: id }), count: listens }));
}

function monday(now) {
  const date = new Date(now);
  date.setUTCHours(0, 0, 0, 0);
  return date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
}

function weeklyReport(snapshot, now) {
  if (snapshot?.status === 'disabled') {
    const start = monday(now);
    const weeks = Array.from({ length: 6 }, (_, index) =>
      new Date(start - (6 - index) * weekMs).toISOString().slice(0, 10));
    return { status: 'example', weeks };
  }
  if (snapshot?.status === 'expired') return { status: 'expired', weeks: [] };
  if (snapshot?.status === 'published') {
    try {
      openMetrics(snapshot.rows); // Reuse the public contract and fail closed on raw or duplicate rows.
      const weeks = [...new Set(snapshot.rows.map(row => row.week))].sort();
      if (weeks.every(week => Date.parse(week) + weekMs <= now)) return { status: 'published', weeks };
    } catch { /* Invalid snapshots never fall back to example figures. */ }
  }
  return { status: 'unavailable', weeks: [] };
}

// Thin cuts divide each bar like the scale of a tape deck's level meter.
// The continuous baseline and adjacent number preserve the exact displayed value.
function meter(value, peak) {
  const size = value / peak * 600;
  return `<svg class="stats-meter" aria-hidden="true" viewBox="0 0 600 26" preserveAspectRatio="none">
    <path d="M0 12H600" stroke="var(--divider)" stroke-width="20" stroke-dasharray="8 2"/>
    <path d="M0 12H${size}" stroke="currentColor" stroke-width="20" stroke-dasharray="8 2"/>
    <path d="M0 25H${size}" stroke="currentColor" stroke-width="2"/>
  </svg>`;
}

function chart(t, lang, rows, view, period, status) {
  if (!rows.length) return `<p class="stats-empty">${t.empty}</p>`;
  rows.sort((a, b) => b.count - a.count);
  const number = new Intl.NumberFormat(lang);
  return `<table class="stats-chart" aria-label="${t[status]} · ${t[view]} · ${period}">
    <thead><tr><th scope="col">${view === 'downloads' ? t.edition : t[view]}</th><th scope="col">${view === 'downloads' ? t.downloads : t.plays}</th></tr></thead>
    <tbody>${rows.map(({ name, detail, count }, i) => `<tr>
      <th scope="row"><span class="stats-rank" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
        <span>${escape(name)}${detail ? `<small>${escape(detail)}</small>` : ''}</span></th>
      <td>${meter(count, rows[0].count)}<strong>${number.format(count)}</strong></td>
    </tr>`).join('')}</tbody>
  </table>`;
}

function pendingChart(t, lang, view, now) {
  const start = monday(now);
  const close = new Date(start + weekMs);
  const date = new Intl.DateTimeFormat(lang, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  const day = new Intl.DateTimeFormat(lang, { weekday: 'short', timeZone: 'UTC' });
  const current = Math.floor((now - start) / 86400000);
  return `<section class="stats-pending">
    <div class="stats-when">
      <div><h2>${t.closes}</h2><strong><time datetime="${close.toISOString()}">${date.format(close)}</time> · 00:00 UTC</strong></div>
      <div><h2>${view === 'downloads' ? t.downloadMinimum : t.minimum}</h2><strong>20</strong></div>
    </div>
    <div class="stats-days">${Array.from({ length: 7 }, (_, i) =>
      `<div${i === current ? ' aria-current="date"' : ''}>
        <svg viewBox="0 0 90 18" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 9H90" stroke="${i < current ? 'var(--ink)' : i === current ? 'var(--accent)' : 'var(--divider)'}" stroke-width="18" stroke-dasharray="4 2"/>
        </svg>${day.format(start + i * 86400000)}
      </div>`).join('')}</div>
    <p class="stats-note">${view === 'downloads' ? t.downloadPending : t.pending}</p>
    <a class="stats-sample" href="?example=1&amp;view=${view}">
      <svg viewBox="0 0 48 32" width="48" height="32" aria-hidden="true">
        <path d="M0 4H46M0 16H33M0 28H20" stroke="currentColor" stroke-width="6" stroke-dasharray="4 2"/>
      </svg><span><small>${t.example}</small>${t.show} →</span>
    </a>
  </section>`;
}

export function renderStats({ lang, catalog, url, snapshot, now = Date.now() }) {
  const t = labels[lang];
  const requested = url.searchParams.get('view');
  const view = kinds.includes(requested) ? requested : 'author';
  const downloads = view === 'downloads';
  // Validate delivery figures independently. An absent download series never reuses play counts.
  if (downloads && snapshot?.status === 'published') {
    const values = snapshot.downloads ?? [];
    const valid = Array.isArray(values) && values.every(row => row?.kind === 'edition' && Object.keys(row).length === 4);
    snapshot = valid ? { status: 'published', rows: values.map(({ kind, id, downloads, week }) =>
      ({ kind, id, week, listens: downloads })) } : null;
  }
  const pending = snapshot?.status === 'published' && Array.isArray(snapshot.rows) && snapshot.rows.length === 0;
  const preview = pending && url.searchParams.get('example') === '1';
  const { status, weeks } = weeklyReport(preview ? { status: 'disabled' } : snapshot, now);
  const example = status === 'example';
  const query = url.searchParams.get('week');
  const week = weeks.includes(query) ? query : weeks.at(-1);
  const index = weeks.indexOf(week);
  const rows = !week ? [] : example ? exampleRows(view, index) : publishedRows(catalog, snapshot.rows, downloads ? 'edition' : view, week);
  const period = week ? new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', year: 'numeric',
    timeZone: 'UTC' }).formatRange(new Date(week), new Date(Date.parse(week) + 6 * 86400000)) : '';
  const href = (kind, date) => '?view=' + kind + (preview ? '&amp;example=1' : '') + (date ? '&amp;week=' + date : '');
  const arrow = (offset, title, symbol) => {
    const target = weeks[index + offset];
    return target
      ? `<a href="${href(view, target)}" aria-label="${title}" title="${title}">${symbol}</a>`
      : `<span aria-hidden="true">${symbol}</span>`;
  };
  return `<div class="stats-page">
    <div class="stats-head eyebrow">Open Analytics <span>${pending && !preview ? t.active : t[status]}</span></div>
    <h1>${downloads ? t.downloadTitle : t.title}</h1>
    ${example ? `<p class="stats-note">${preview ? t.demo : t.off}</p>` : ''}
    ${preview ? `<a class="stats-back" href="?view=${view}">← ${t.back}</a>` : ''}
    <div class="stats-controls">
      <div class="stats-views" role="navigation" aria-label="${t.views}">
        ${kinds.map(kind => `<a href="${href(kind, week)}"${kind === view ? ' aria-current="page"' : ''}>${t[kind]}</a>`).join('')}
      </div>
      ${week ? `<div class="stats-period" role="group" aria-label="${t.week}">
        ${arrow(-1, t.previous, '←')}<time datetime="${week}">${period}</time>${arrow(1, t.next, '→')}
      </div>` : ''}
    </div>
    ${pending && !preview ? pendingChart(t, lang, view, now) :
      weeks.length ? chart(t, lang, rows, view, period, status) : ''}
    <p class="stats-note">${t.by[view]}</p>
    <div class="stats-bottom">
      <section><h2>${downloads ? t.downloadMethod : t.method}</h2>
        ${!downloads && snapshot?.status === 'published' ? `<p>${t.opt}</p>` : ''}
        <p>${downloads ? t.downloadCounting : t.counting}</p><p>${t.threshold}</p></section>
      <section><h2>${t.exports}</h2>
        <a href="/api/analytics/weekly">JSON <span aria-hidden="true">↗</span></a>
        <a href="/api/analytics/metrics">OpenMetrics <span aria-hidden="true">↗</span></a>
      </section>
    </div>
  </div>`;
}

export const statsCSS = `
.stats-page{font-variant-numeric:tabular-nums}
.stats-head{display:flex;align-items:center;gap:1rem;flex-wrap:wrap}
.stats-head span{display:inline-flex;align-items:center;gap:.5rem;color:var(--ink)}
.stats-head span:before{content:"";width:.65rem;height:.65rem;border-radius:50%;background:var(--accent)}
.stats-page h1{font-size:clamp(1.95rem,7.35vw,5.6rem);line-height:1.04;overflow-wrap:anywhere;margin:.85rem 0 1rem}
.stats-note,.stats-bottom p{max-width:72ch;line-height:1.5;color:var(--soft);margin:.65rem 0}
.stats-controls,.stats-views,.stats-period{display:flex;align-items:center}
.stats-controls{margin-top:clamp(2rem,5vw,4rem);gap:1rem;flex-wrap:wrap;justify-content:space-between;border-bottom:2px solid var(--ink)}
.stats-views{gap:clamp(1rem,2.5vw,2rem);flex-wrap:wrap}
.stats-views a,.stats-period a{color:inherit;text-decoration:none}
.stats-views a{padding:.8rem 0;font-size:clamp(1rem,2.3vw,1.65rem);letter-spacing:-.04em;font-weight:700;color:var(--soft);border-bottom:4px solid transparent}
.stats-views [aria-current],.stats-views a:hover{color:var(--ink);border-color:var(--accent)}
.stats-period{gap:.65rem;font:600 .85rem var(--mono);letter-spacing:-.04em}
.stats-period a,.stats-period span{display:grid;place-items:center;width:2.75rem;height:2.75rem;font:1.35rem Arial,sans-serif}
.stats-period span{color:var(--divider)}
.stats-period a:hover{background:var(--ink);color:var(--paper)}
.stats-pending{padding:1.75rem 0;border-bottom:1px solid var(--divider)}
.stats-when{display:flex;flex-wrap:wrap;justify-content:space-between;gap:1.2rem}
.stats-when h2,.stats-sample small{display:block;color:var(--soft);margin:0 0 .45rem;font:500 .78rem var(--mono);letter-spacing:.04em;text-transform:uppercase}
.stats-when strong{font-size:clamp(1.25rem,3vw,2.4rem);letter-spacing:-.04em}
.stats-days{display:grid;grid-template-columns:repeat(7,1fr);gap:.5rem;margin:1.7rem 0;color:var(--soft);font:500 clamp(.68rem,2vw,.85rem) var(--mono);text-transform:uppercase}
.stats-days svg{display:block;width:100%;height:1.6rem;margin-bottom:.6rem}
.stats-days [aria-current]{color:var(--ink);font-weight:bold;text-decoration:underline;text-underline-offset:.2rem}
.stats-sample{display:inline-flex;align-items:center;gap:1rem;margin-top:.85rem;color:var(--ink);text-decoration:none;font-weight:bold}
.stats-sample svg{color:var(--accent)}
.stats-sample:hover,.stats-back{text-decoration:underline;color:var(--ink)}
.stats-chart,.stats-chart thead,.stats-chart tbody{display:block}
.stats-chart{width:100%;border-collapse:collapse;table-layout:fixed;margin:0 0 1rem}
.stats-chart :is(th,td){padding:0;text-align:left;overflow-wrap:anywhere}
.stats-chart tr{display:grid;grid-template-columns:34% 1fr;align-items:center;border-bottom:1px solid var(--divider);padding:1.22rem 0;gap:1rem}
.stats-chart thead tr{padding:.9rem 0}
.stats-chart thead th,.stats-rank{font:500 .77rem var(--mono);text-transform:uppercase;letter-spacing:.065em;color:var(--soft)}
.stats-chart thead th:last-child{text-align:right}
.stats-chart tbody th{display:flex;align-items:baseline;gap:clamp(.65rem,2vw,1.7rem);font-size:clamp(1.05rem,2vw,1.55rem);line-height:1.15;letter-spacing:-.035em}
.stats-chart small{display:block;font:400 .85rem/1.35 var(--mono);letter-spacing:0;color:var(--soft);margin-top:.3rem}
.stats-chart td{display:grid;grid-template-columns:minmax(0,1fr) minmax(5ch,auto);align-items:center;gap:1.3rem;font-size:clamp(1.35rem,3vw,2.25rem);letter-spacing:-.05em}
.stats-chart strong{text-align:right;max-width:100%}
.stats-meter{display:block;width:100%;height:1.35rem;color:var(--ink)}
.stats-chart tbody tr:first-child .stats-meter{color:var(--accent)}
.stats-empty{padding:3rem 0;border-bottom:1px solid var(--divider)}
.stats-bottom{margin-top:clamp(2.5rem,5vw,5rem);padding-top:1.5rem;border-top:1px solid var(--ink);display:grid;grid-template-columns:2fr 1fr;gap:2.5rem}
.stats-bottom h2{margin:0 0 .85rem;font-size:1.28rem;letter-spacing:-.035em}
.stats-bottom a{display:flex;justify-content:space-between;align-items:center;min-height:2.8rem;border-bottom:1px solid var(--divider);font:500 .9rem var(--mono);color:inherit;text-decoration:none}
.stats-bottom a:hover{text-decoration:underline}
@media(max-width:48rem){
 .stats-controls{display:grid;gap:.6rem;grid-template-columns:100%}
 .stats-period,.stats-views{justify-content:space-between}
 .stats-views{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 .7rem}
 .stats-views a{overflow-wrap:anywhere}
 .stats-period{grid-row:1;gap:.1rem;font-size:clamp(.67rem,3vw,.9rem)}
 .stats-views a{font-size:clamp(.88rem,4.2vw,1.4rem)}
 .stats-days{gap:.22rem}
 .stats-chart tr{grid-template-columns:minmax(0,1fr) auto;gap:.65rem;padding:1rem 0}
 .stats-chart tbody tr{grid-template-rows:auto auto}
 .stats-chart td{display:contents}
 .stats-chart strong{grid-column:2;grid-row:1;align-self:start;font-size:1.3rem}
 .stats-meter{grid-row:2;grid-column:1/-1;height:.85rem}
 .stats-bottom{grid-template-columns:1fr;gap:1.5rem}
}`;
