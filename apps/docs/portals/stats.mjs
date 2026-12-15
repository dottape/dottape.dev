import { navigation } from './observatory.mjs';
import { copy } from './observatory-labels.mjs';
import { cassette, preview } from './edition-art.mjs';
import { demos, nodes, players } from '../registry/pins.mjs';
const periods = ['live', 'today', '7d', '30d', '12m', 'all'];
const views = ['edition', 'track', 'author', 'downloads'];
const labels = {
  en: {
    peak: 'Peak', more: 'More positions',
    players: 'Plays by player', nodes: 'Downloads by node',
    playHint: 'Includes plays of matching local copies.', deliveryHint: 'Only complete deliveries of public tapes count.',
    base: 'Audio edition', illustrated: 'Illustrated edition',
    strap: 'Public tapes', periods: ['Last 24 h', 'Today', '7 days', '30 days', '12 months', 'All time'],
    select: 'Select period', listens: 'Plays', downloads: 'Downloads', edition: 'Editions', track: 'Tracks', author: 'Authors',
    updated: 'Updated', activity: 'Activity', table: 'View exact counts', date: 'Period', ranking: 'Rankings',
    rise: 'On the rise', comparison: 'More plays in the last seven UTC days, including today, than in the previous seven.',
    none: 'No increases yet.', empty: 'No activity in this period yet.', missing: 'No public track credits for these plays yet.',
    unavailable: 'Live figures are temporarily unavailable.', old: 'Included in the totals without hourly detail',
    note: 'Plays count with consent. Downloads count complete file deliveries. Each count starts at one. Totals update every 30 seconds and charts every minute.',
    method: 'How we count', exports: 'Public data', credits: 'Coauthors can share the same plays.',
  },
  it: {
    peak: 'Picco', more: 'Altre posizioni',
    players: 'Ascolti per lettore', nodes: 'Download per nodo',
    playHint: 'Sono inclusi gli ascolti delle copie locali riconosciute.', deliveryHint: 'Contiamo solo le consegne complete di cassette pubbliche.',
    base: 'Edizione audio', illustrated: 'Edizione illustrata',
    strap: 'Cassette pubbliche', periods: ['Ultime 24 h', 'Oggi', '7 giorni', '30 giorni', '12 mesi', 'Sempre'],
    select: 'Seleziona periodo', listens: 'Ascolti', downloads: 'Download', edition: 'Edizioni', track: 'Brani', author: 'Autori',
    updated: 'Aggiornamento', activity: 'Attività', table: 'Mostra i valori esatti', date: 'Periodo', ranking: 'Classifiche',
    rise: 'In crescita', comparison: 'Ascolti in più negli ultimi sette giorni UTC, oggi compreso, rispetto ai sette precedenti.',
    none: 'Ancora nessun aumento.', empty: 'Nessuna attività in questo periodo.', missing: 'Per questi ascolti mancano ancora i crediti pubblici dei brani.',
    unavailable: 'I dati in tempo reale sono temporaneamente indisponibili.', old: 'Inclusi nei totali senza dettaglio orario',
    note: 'Gli ascolti richiedono il consenso. I download contano le consegne complete. Il conteggio parte dal primo evento. I totali si aggiornano ogni 30 secondi e i grafici ogni minuto.',
    method: 'Come contiamo', exports: 'Dati pubblici', credits: 'Più autori possono condividere gli stessi ascolti.',
  },
  fr: {
    peak: 'Pic', more: 'Autres positions',
    players: 'Écoutes par lecteur', nodes: 'Téléchargements par nœud',
    playHint: 'Les écoutes des copies locales reconnues sont incluses.', deliveryHint: 'Seuls les envois complets de cassettes publiques comptent.',
    base: 'Édition audio', illustrated: 'Édition illustrée',
    strap: 'Cassettes publiques', periods: ['Dernières 24 h', 'Aujourd’hui', '7 jours', '30 jours', '12 mois', 'Depuis le début'],
    select: 'Choisir la période', listens: 'Écoutes', downloads: 'Téléchargements', edition: 'Éditions', track: 'Pistes', author: 'Auteurs',
    updated: 'Mise à jour', activity: 'Activité', table: 'Voir les chiffres exacts', date: 'Période', ranking: 'Classements',
    rise: 'En progression', comparison: 'Écoutes supplémentaires au cours des sept derniers jours UTC, aujourd’hui inclus, par rapport aux sept jours précédents.',
    none: 'Aucune hausse pour le moment.', empty: 'Aucune activité pour cette période.', missing: 'Les crédits publics des pistes manquent encore pour ces écoutes.',
    unavailable: 'Les données en direct sont temporairement indisponibles.', old: 'Inclus dans les totaux sans détail horaire',
    note: 'Les écoutes nécessitent un consentement. Les téléchargements correspondent aux livraisons complètes. Chaque événement compte dès le premier. Les totaux sont actualisés toutes les 30 secondes et les graphiques chaque minute.',
    method: 'Méthode de calcul', exports: 'Données publiques', credits: 'Les coauteurs peuvent partager les mêmes écoutes.',
  },
  es: {
    peak: 'Pico', more: 'Más posiciones',
    players: 'Escuchas por reproductor', nodes: 'Descargas por nodo',
    playHint: 'Incluye las escuchas de copias locales reconocidas.', deliveryHint: 'Solo cuentan las entregas completas de casetes públicos.',
    base: 'Edición de audio', illustrated: 'Edición ilustrada',
    strap: 'Casetes públicos', periods: ['Últimas 24 h', 'Hoy', '7 días', '30 días', '12 meses', 'Siempre'],
    select: 'Elegir período', listens: 'Escuchas', downloads: 'Descargas', edition: 'Ediciones', track: 'Pistas', author: 'Autores',
    updated: 'Actualización', activity: 'Actividad', table: 'Ver cifras exactas', date: 'Período', ranking: 'Clasificaciones',
    rise: 'En alza', comparison: 'Escuchas adicionales en los últimos siete días UTC, incluido hoy, frente a los siete días anteriores.',
    none: 'Todavía no hay aumentos.', empty: 'Sin actividad en este período.', missing: 'Aún faltan créditos públicos de las pistas para estas escuchas.',
    unavailable: 'Los datos en directo no están disponibles temporalmente.', old: 'Incluidos en los totales sin desglose horario',
    note: 'Las escuchas requieren consentimiento. Las descargas cuentan las entregas completas. Cada evento cuenta desde el primero. Los totales se actualizan cada 30 segundos y los gráficos cada minuto.',
    method: 'Cómo contamos', exports: 'Datos públicos', credits: 'Los coautores pueden compartir las mismas escuchas.',
  },
};

const html = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const validCount = n => Number.isSafeInteger(n) && n >= 0;
const counts = item => validCount(item?.listens) && validCount(item?.downloads);
const validTime = time => typeof time === 'string' && Number.isFinite(Date.parse(time));
function valid(data) {
  return data?.status === 'live' && validTime(data.asOf) && periods.includes(data.period) &&
    counts(data.totals) && counts(data.unassigned) &&
    Array.isArray(data.series) && data.series.every(point => counts(point) && validTime(point.bucket)) &&
    Array.isArray(data.rows) && data.rows.every(row => counts(row) && ['edition','track','author'].includes(row.kind) &&
      typeof row.name === 'string' && typeof row.id === 'string' && Number.isSafeInteger(row.growth));
}

function histogram(data, t, lang, number) {
  const { series, period } = data;
  if (!series.length) return `<p class="live-empty">${t.empty}</p>`;
  const hourly = period === 'live' || period === 'today';
  const monthly = period === '12m' || period === 'all';
  const format = new Intl.DateTimeFormat(lang, { timeZone: 'UTC', month: 'short',
    ...monthly ? { year: 'numeric' } : { day: 'numeric' },
    ...hourly && { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
  });
  const date = point => format.format(new Date(point.bucket));
  const showPlot = series.some(point => point.listens || point.downloads);
  const peak = Math.max(1, ...series.flatMap(p => [p.listens, p.downloads]));
  const peaks = ['listens','downloads'].map(key => {
    const point = series.reduce((best,p) => p[key] > best[key] ? p : best);
    return point[key] ? `<li class="live-${key}">${t.peak} · ${t[key]} <b>${number(point[key])}</b> · ${date(point)} UTC</li>` : '';
  }).join('');
  const step = 1000 / series.length;
  const width = Math.min(42, step * .36);
  const bars = series.map((p, index) => {
    const center = step * (index + .5);
    return `<g><title>${date(p)} UTC · ${number(p.listens)} ${t.listens} · ${number(p.downloads)} ${t.downloads}</title>${
      ['listens', 'downloads'].map((key, side) => {
        if (!p[key]) return '';
        const height = Math.max(2, 146 * p[key] / peak);
        return `<rect class="live-${key}" x="${center + (side ? .05 : -1.05) * width}" y="${150 - height}" width="${width}" height="${height}"/>`;
      }).join('')
    }</g>`;
  }).join('');
  return `<figure class="live-plot">
    <figcaption class="dt-section-title"><span class="dt-index">01</span>${t.activity}<b>UTC</b></figcaption>
    ${showPlot ? `<div><span>${number(peak)}</span><svg viewBox="0 0 1000 151" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 4H1000M0 77H1000" stroke="var(--rule)" stroke-dasharray="8 4 2 4"/>
      <path d="M0 150H1000${series.map((_, i) => `M${step * i} 150v-7`).join('')}M1000 150v-7" stroke="var(--ink)" vector-effect="non-scaling-stroke"/>
      ${bars}</svg></div>
    <div class="live-axis"><span>${date(series[0])}</span>${series.length > 1 ? `<span>${date(series.at(-1))}</span>` : ''}</div>` : ''}
    ${!data.totals.listens && !data.totals.downloads ? `<p class="live-empty">${t.empty}</p>` : ''}
    ${showPlot ? `<ul class="live-peaks">${peaks}</ul>` : ''}
    <details id="live-count-table"><summary>${t.table}</summary><table>
      <thead><tr><th scope="col">${t.date} UTC</th><th scope="col">${t.listens}</th><th scope="col">${t.downloads}</th></tr></thead>
      <tbody>${series.map(p => `<tr><th scope="row">${date(p)}</th><td>${number(p.listens)}</td><td>${number(p.downloads)}</td></tr>`).join('')}</tbody>
    </table></details></figure>`;
}

function ranks(rows, key, number, empty, lang) {
  const values = rows.filter(row => row[key] > 0).sort((a,b) => b[key] - a[key] || a.id.localeCompare(b.id));
  if (!values.length) return `<p class="live-empty">${empty}</p>`;
  const items = values.map((row, i) => {
    const size = row[key] / values[0][key] * 500;
    return `<li><span aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
      <div>${row.kind === 'author' ? '' : preview(row.id, lang)}${html(row.name)}${row.detail ? `<small>${html(row.detail)}</small>` : ''}
      <svg viewBox="0 0 500 10" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 5H500" stroke="var(--divider)"/>
        <path d="M0 5H500" stroke="var(--rule)" stroke-width="6" stroke-dasharray="1.5 23.5"/>
        <path d="M0 5H${size}" stroke="currentColor" stroke-width="2"/>
        <path d="M${size} 0v10" stroke="currentColor" stroke-width="3"/>
      </svg></div>
      <strong>${key === 'growth' ? '+' : ''}${number(row[key])}</strong></li>`;
  });
  const first = `<ol class="live-ranks">${items.slice(0,3).join('')}</ol>`;
  return items.length <= 3 ? first : first + `<details id="live-rank-${key}"><summary>${labels[lang].more} · ${number(items.length-3)}</summary>
    <ol class="live-ranks" start="4">${items.slice(3).join('')}</ol></details>`;
}

// The two lists have independent denominators. Do not join player and node
// observations, or derive a source from a matching title, edition or file.
function breakdown(data, metric, t, lang, number) {
  const plays = metric === 'listens';
  const id = plays ? 'players' : 'nodes';
  const sources = plays ? players : nodes;
  const list = plays ? data.players : data.deliveries;
  const total = data.totals[metric];
  const percent = new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 1 });
  const valid = Array.isArray(list) && list.length > 0 && list.length <= sources.length &&
    list.every(row => validCount(row?.[metric]) && sources.some(s => s.id === row.id)) &&
    new Set(list.map(row => row.id)).size === list.length &&
    list.reduce((sum, row) => sum + row[metric], 0) === total;
  const entries = valid && list.map(row => {
    const source = sources.find(s => s.id === row.id);
    const value = row[metric];
    const share = total ? value / total : 0;
    const label = plays ? source.name : new URL(source.origin).hostname;
    return `<li><span>${html(label)}</span><strong>${number(value)}</strong><small>${total ? percent.format(share) : '—'}</small>
      <svg viewBox="-28 -28 56 56" aria-hidden="true" fill="none">
        <circle r="25" stroke="var(--soft)" pathLength="100" stroke-dasharray=".6 4.4" stroke-width="3"/>
        <circle r="19" stroke="var(--divider)" stroke-width="5"/>
        ${share ? `<circle r="19" stroke="currentColor" stroke-width="5" pathLength="100" stroke-dasharray="${share*100} 100" transform="rotate(-90)"/>` : ''}
        <path d="M-5 0H5M0 -5V5M0 -22V-28" stroke="currentColor"/>
      </svg></li>`;
  }).join('');
  return `<section id="${id}">
    <h2 class="dt-section-title"><span class="dt-index">${plays ? '02' : '03'}</span>${t[id]}</h2>
    <p class="live-note">${plays ? t.playHint : t.deliveryHint}</p>
    ${valid ? `<ul>${entries}</ul>` : `<p class="live-empty">${t.unavailable}</p>`}
  </section>`;
}

export function renderStats({ lang, url, snapshot: data }) {
  const t = labels[lang];
  const title = `<div class="live-title portal-hero dt-spread"><div><p class="dt-kicker dt-hatched">${t.strap}</p>
    <h1 lang="en">Open Analytics <span>Live</span></h1></div><div class="live-deck">${cassette(demos[1], lang)}</div></div>${navigation(lang, "music")}`;
  if (!valid(data)) return `<div class="live-page" data-live-dashboard>${title}<p role="status">${t.unavailable}</p></div>`;
  const requested = url.searchParams.get('view');
  const view = views.includes(requested) ? requested : data.totals.downloads && !data.totals.listens ? 'downloads' : 'edition';
  const { period, totals, unassigned } = data;
  const number = new Intl.NumberFormat(lang).format;
  const href = (period, view) => `?period=${period}&amp;view=${view}`;
  function tabs(items, active, label, name, link) {
    return `<nav class="live-nav" aria-label="${label}">${items.map((item, i) =>
      `<a href="${link(item)}"${active === item ? ' aria-current="page"' : ''}>${name(item, i)}</a>`).join('')}</nav>`;
  }
  const clock = new Intl.DateTimeFormat(lang, { timeZone:'UTC', day:'numeric', month:'short', hourCycle:'h23',
    hour:'2-digit', minute:'2-digit', second:'2-digit' }).format(new Date(data.asOf));
  const rows = data.rows.filter(row => row.kind === (view === 'downloads' ? 'edition' : view)).map(row => {
    if (row.kind !== 'edition') return row;
    const detail = row.detail === 'illustrated' ? t.illustrated : row.detail === 'self-contained' ? t.base : row.detail;
    return { ...row, detail };
  });
  const key = view === 'downloads' ? 'downloads' : 'listens';
  const old = unassigned.listens || unassigned.downloads;
  const noRows = view === 'author' && totals.listens ? t.missing : t.empty;
  return `<div class="live-page" data-live-dashboard>
    ${title}
    ${tabs(periods, period, t.select, (_, i) => t.periods[i], item => href(item, view))}
    <div class="dt-spread live-summary">
    <div data-live-totals>
      <dl class="live-counts">${['listens','downloads'].map(metric => `<div class="live-${metric}">
        <dt>${t[metric]}</dt><dd>${number(totals[metric])}</dd></div>`).join('')}</dl>
      <p class="live-clock">${t.updated} · <time datetime="${html(data.asOf)}">${clock} UTC</time></p>
    ${old ? `<p class="live-note">${t.old} · ${number(unassigned.listens)} ${t.listens} · ${number(unassigned.downloads)} ${t.downloads}</p>` : ''}
    </div>
    ${histogram(data, t, lang, number)}
    </div>
    <div class="live-sources" data-live-sources>
      ${breakdown(data, 'listens', t, lang, number)}
      ${breakdown(data, 'downloads', t, lang, number)}
    </div>
    <h2 class="dt-section-title"><span class="dt-index">04</span>${t.ranking}</h2>
    ${tabs(views, view, t.ranking, item => t[item], item => href(period, item))}
    <div class="live-split">
      <section><h3>${t[key]} · ${t.periods[periods.indexOf(period)]}</h3>
        ${view === 'author' ? `<p class="live-note">${t.credits}</p>` : ''}
        ${ranks(rows, key, number, noRows, lang)}
      </section>
      ${view !== 'downloads' ? `<section><h3><span aria-hidden="true">↗</span> ${t.rise}</h3>
        <p class="live-note">${t.comparison}</p>${ranks(rows, 'growth', number, t.none, lang)}</section>` : ''}
    </div>
    <div class="live-foot"><p>${t.note}</p>
      <a href="https://dottape.dev/${lang === 'en' ? '' : lang + '/'}open-analytics/">${t.method} ↗</a>
      <a href="?section=network">${copy[lang].history}</a>
      <nav aria-label="${t.exports}"><a href="/api/analytics/live?period=${period}">JSON ↗</a><a href="/api/analytics/metrics">OpenMetrics ↗</a></nav>
    </div>
  </div>`;
}

export const statsCSS = `
.live-page{overflow-wrap:anywhere;--tech:500 .8rem/1.45 var(--mono);font-variant-numeric:tabular-nums}
.live-title{grid-template-columns:minmax(0,59fr) minmax(0,36fr)}
.live-title h1{font-size:clamp(2rem,6.1vw,5.1rem);margin:.7rem 0 0;letter-spacing:var(--display-tracking)}
.live-title h1 span{white-space:nowrap;color:var(--accent)}
.live-title h1 span:before,.live-counts dt:before{content:'';display:inline-block;width:.27em;aspect-ratio:1;border-radius:50%;background:currentColor;vertical-align:.22em;margin-right:.09em}
.live-deck{width:100%;max-width:24rem;justify-self:end}
.live-nav{display:flex;flex-wrap:wrap;border-block:1px solid var(--ink);gap:0 1.8rem}
.live-nav a{font:600 .94rem/1.45 var(--mono);letter-spacing:-.02em;text-decoration:none;padding:1rem .15rem .83rem;border-bottom:2px solid transparent;color:var(--soft)}
.live-nav a[aria-current],.live-nav a:hover{color:var(--ink);border-color:var(--accent)}
.live-counts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));margin:0 0 1rem}
.live-counts div+div{border-left:1px solid var(--divider);padding-left:clamp(.65rem,3vw,2.4rem)}
.live-counts dt{font-size:clamp(.9rem,1.8vw,1.25rem);font-weight:bold;letter-spacing:-.025em}
.live-counts dt:before{width:.65em;border-radius:0;margin-right:.4em;vertical-align:.02em}
.live-counts dd{font:700 clamp(2.1rem,4.7vw,4.2rem)/1.05 var(--mono);margin:.45rem 0 0;letter-spacing:-.07em}
.live-listens{fill:var(--accent);color:var(--accent)}
.live-downloads{fill:var(--ink)}
.live-clock,.live-axis,.live-plot div>span,.live-ranks li>span,.live-foot nav{font:var(--tech);color:var(--soft)}
.live-clock{margin-top:1.55rem}
.live-summary{margin-block:var(--block-space);align-items:start}
.live-summary [data-live-totals]{position:sticky;top:2rem}
.live-plot{min-width:0}
.live-plot div:first-of-type{display:flex;align-items:start;gap:.8rem;margin-top:1.2rem}
.live-plot div:first-of-type span{flex:none;max-width:35%;margin-top:-.2rem}
.live-plot svg{flex:1;width:100%;height:clamp(8rem,14vw,11rem);min-width:0}
.live-axis{display:flex;justify-content:space-between;margin-top:.4rem;gap:.5rem}
.live-plot details{margin-top:1rem;font-size:.95rem}
.live-peaks{list-style:none;padding:0;margin:1rem 0 0;font:var(--tech)}
.live-peaks li{padding:.35rem 0;border-top:1px solid var(--divider)}
.live-peaks li:before{content:'';display:inline-block;width:.58rem;height:.58rem;background:currentColor;margin-right:.45rem}
.live-plot summary,.live-split summary{cursor:pointer;width:fit-content;text-decoration:underline;text-underline-offset:.2em}
.live-plot table{width:100%;border-collapse:collapse;table-layout:fixed;margin-top:1rem}
.live-plot td,.live-plot th{text-align:right;padding:.45rem .15rem;border-bottom:1px solid var(--divider)}
.live-plot th:first-child{text-align:left}
.live-page h2+.live-nav{border-top:0}
.live-sources{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--column-gap);margin-bottom:var(--block-space)}
.live-sources section{scroll-margin-block-start:2rem}
.live-sources ul{list-style:none;padding:0;margin:1.35rem 0 0}
.live-sources li{display:grid;grid-template-columns:clamp(2.7rem,5vw,4rem) minmax(0,1fr) auto 6ch;align-items:center;gap:.45rem .8rem;padding:.75rem 0;border-top:1px solid var(--divider);font:500 1rem/1.35 var(--mono)}
.live-sources strong{font-size:1.35rem}
.live-sources small{color:var(--soft);text-align:right}
.live-sources svg{grid-column:1;grid-row:1;width:100%;height:auto}
#players svg{color:var(--accent)}
.live-split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:2rem;margin-top:2rem}
.live-split section:only-child{grid-column:1/-1}
.live-split section+section{padding-left:2rem;border-left:1px solid var(--divider)}
.live-split h3{font-size:1.5rem}
.live-split h3 span,.live-ranks:not([start]) li:first-child div>svg{color:var(--accent)}
.live-note,.live-empty,.live-foot p,.live-ranks small{color:var(--soft);margin-top:.7rem}
.live-split details{margin-top:1rem}
.live-ranks{list-style:none;padding:0;margin:1.3rem 0 0}
.live-ranks li{display:grid;grid-template-columns:auto minmax(0,1fr) minmax(0,max-content);gap:1rem;align-items:baseline;border-top:1px solid var(--divider);padding:1rem 0}
.live-ranks li>div{font-size:1.2rem;font-weight:bold;letter-spacing:-.025em}
.live-ranks strong{font:700 1.25rem var(--mono);max-width:9ch}
.live-ranks small{display:block;font-weight:400;font-size:.95rem;margin-top:.2rem}
.live-ranks .edition-preview{float:left;margin-right:1rem}
.live-ranks li>div>svg{display:block;width:100%;height:.7rem;overflow:visible;margin-top:.65rem;clear:left}
.live-foot{border-top:1px solid var(--ink);display:flex;align-items:baseline;gap:1rem;flex-wrap:wrap;margin-top:3rem;padding-top:1.2rem}
.live-foot p{width:100%;margin:0;max-width:74ch}
.live-foot nav{display:flex;gap:1rem;flex-wrap:wrap}
@media(max-width:58rem){
.live-summary{grid-template-columns:minmax(0,1fr);gap:2rem}
.live-summary [data-live-totals]{position:static}
.live-clock{margin-top:1rem}
}
@media(max-width:760px){
.live-sources,.live-split{grid-template-columns:minmax(0,1fr)}
.live-sources li{font-size:.84rem;column-gap:.6rem}
.live-split section+section{border-left:0;border-top:1px solid var(--divider);padding:1.5rem 0 0}
.live-nav{gap:0 1rem}
.live-nav a{font-size:.95rem}
.live-title{gap:1rem}
.live-title h1{font-size:clamp(2rem,8vw,3.6rem)}
.live-plot table{font-size:.8rem}
}
@media(max-width:560px){
.live-title{grid-template-columns:minmax(0,1fr);gap:1.4rem}
.live-deck{max-width:19rem;justify-self:center}
.live-title h1{font-size:clamp(2.3rem,10vw,3.5rem)}
.live-nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 .5rem}
.live-page h2+.live-nav{grid-template-columns:repeat(2,minmax(0,1fr))}
.live-nav a{padding:.75rem 0 .45rem;font-size:.86rem}
.live-counts dt{font-size:.82rem}
.live-sources li{grid-template-columns:2.9rem minmax(0,1fr) auto;gap:.15rem .65rem}
.live-sources svg{grid-row:1/3}
.live-sources li span{grid-row:1/3}
.live-sources strong{text-align:right;font-size:1.1rem}
.live-sources small{grid-column:3}
.live-plot div>span,.live-clock{font-size:.72rem}
.live-ranks li{gap:.65rem}
}
`;
