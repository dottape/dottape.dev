import { dashboard, dashboardCSS, controls } from './dashboard.mjs';
import { operations, operationsCSS } from './operations.mjs';
import { repositories, repositoriesCSS } from './repositories.mjs';
import { geography, geographyCSS } from './geography.mjs';
import { checkLabel, copy, metricName, localDefinition, localLimit } from './observatory-labels.mjs';

const sections = ['overview','music','web','github','network','infrastructure','transparency','community','ecosystem','audience','acquisition','bots','adoption','listening'];
const periods = ['24h','7d','30d','90d','1y','all'];
const intervals = ['auto','hour','day','month'];
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const localPath = lang => lang === 'en' ? '/' : '/' + lang + '/';
const time = ms => Number.isFinite(ms) ? new Date(ms).toISOString().slice(0,19).replace('T',' ') : '—';

export function reportQuery(url) {
  const section = url.searchParams.get('section');
  if (!sections.includes(section) || section === 'music') return null;
  if (section === 'community') return '/api/analytics/v1/community';
  const query = new URLSearchParams();
  for (const key of ['period','property','metric','source','granularity']) {
    const value = url.searchParams.get(key);
    if (key === 'period' && !periods.includes(value)) continue;
    if (key === 'granularity' && !intervals.includes(value)) continue;
    if (value && /^[a-z0-9._-]{1,100}$/i.test(value)) query.set(key, value);
  }
  if (['audience','bots','acquisition','ecosystem','adoption','listening'].includes(section) && !query.has('period')) query.set('period','7d');
  if (['web','github','overview'].includes(section) && !query.has('period') &&
      (!query.has('metric') || /^(zone_|github_|web_referrals)/.test(query.get('metric')))) query.set('period','7d');
  const resource = section === 'transparency' ? 'methodology' : section;
  return '/api/analytics/v1/' + resource + (query.size ? '?' + query : '');
}

export function navigation(lang, section) {
  const t = copy[lang];
  return `<nav class="obs-nav" aria-label="Open Analytics">${['overview','audience','acquisition','ecosystem','community','adoption','listening','music','web','bots','github','network','infrastructure','transparency'].map(key =>
    `<a href="?section=${key}"${section === key ? ' aria-current="true"' : ''}>${escape(t.sections[sections.indexOf(key)])}</a>`).join('')}</nav>`;
}

function table(label, columns, rows) {
  return `<div class="obs-table" role="region" aria-label="${escape(label)}" tabindex="0">
    <table aria-label="${escape(label)}"><thead><tr>${columns.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([key,...cells]) => `<tr><th scope="row">${key}</th>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

// Section through a collector, storage plates and a read-out. Decorative, never a data trace.
const overview = `<svg class="obs-drawing" viewBox="0 0 480 156" fill="none" stroke="currentColor" aria-hidden="true">
  <defs><pattern id="section-hatch" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5 5 0" opacity=".5"/></pattern>
    <g id="plate"><rect width="100" height="20" rx="3"/><path d="M7 5h60v10H7z" fill="url(#section-hatch)"/><circle cx="87" cy="10" r="3"/></g></defs>
  <path stroke-dasharray="6 3 1 3" d="M0 72h480M65 6v132M229 6v132M398 6v132" opacity=".55"/>
  <circle cx="65" cy="72" r="49"/><circle cx="65" cy="72" r="41"/><circle cx="65" cy="72" r="16" fill="url(#section-hatch)"/>
  <path d="M24 72h25m32 0h25M65 31v25m0 32v25M114 67h55l-7-6m7 6-7 6M289 67h45l-7-6m7 6-7 6"/>
  <use href="#plate" x="179" y="34"/><use href="#plate" x="179" y="62"/><use href="#plate" x="179" y="90"/>
  <rect x="344" y="29" width="108" height="86" rx="4"/><path d="M353 38h90v53h-90zM356 103h48m-6-12V38m-45 26h90" stroke-dasharray="3 3"/>
  <circle cx="433" cy="103" r="5"/><path d="M0 131h480M16 126v10m98-10v10m65-10v10m100-10v10m65-10v10m108-10v10"/>
  <g stroke="none" fill="currentColor" font-size="12" font-family="monospace" text-anchor="middle"><text x="65" y="151">01 / IN</text><text x="229" y="151">02 / UTC</text><text x="398" y="151">03 / API</text></g></svg>`;

// The plates depict mechanisms, not observations. Only the time series below use public rows.
const plates = {
  web: [
    ['HTTP','CACHE','ORIGIN'],
    `<rect x="13" y="23" width="116" height="89" rx="5"/><path d="M13 44h116M24 55h94v45H24zM34 65h40M34 75h72M34 85h60"/>
      <circle cx="25" cy="34" r="2"/><circle cx="33" cy="34" r="2"/><circle cx="41" cy="34" r="2"/>
      <path d="M129 56h58l-7-6m7 6-7 6M187 85h-58l7-6m-7 6 7 6M290 56h63l-7-6m7 6-7 6M353 85h-63l7-6m-7 6 7 6"/>
      <ellipse cx="239" cy="31" rx="51" ry="14"/><path d="M188 31v69a51 14 0 0 0 102 0V31M188 54a51 14 0 0 0 102 0M188 77a51 14 0 0 0 102 0"/>
      <path fill="url(#h)" d="M188 54a51 14 0 0 0 102 0v23a51 14 0 0 1-102 0z"/>
      <rect x="354" y="23" width="110" height="89" rx="4"/><path d="M354 52h110m-110 30h110M365 37h62m-62 30h62m-62 30h62"/>
      <circle cx="449" cy="37" r="4"/><circle cx="449" cy="67" r="4"/><circle cx="449" cy="97" r="4"/>`,
  ],
  github: [
    ['GIT','MERGE','TAG'],
    `<path d="M12 74h318M74 74C121 74 105 27 152 27H235C279 27 273 74 315 74M74 74C121 74 105 113 152 113H235" stroke-width="2"/>
      <g fill="var(--paper)">${[[26,74],[74,74],[152,27],[235,27],[194,74],[152,113],[235,113],[315,74]].map(([x,y]) =>
        `<circle cx="${x}" cy="${y}" r="9"/><circle cx="${x}" cy="${y}" r="4" fill="url(#h)"/>`).join('')}</g>
      <path d="M330 74h29l-7-6m7 6-7 6M365 74l31-31h67v62h-67zM404 43v62" />
      <circle cx="387" cy="74" r="5"/><path fill="url(#h)" d="M413 52h41v44h-41z"/>`,
  ],
  network: [
    ['NODE','REGISTRY','NODE'],
    `<defs><g id="node"><rect width="114" height="78" rx="5"/><rect x="8" y="8" width="98" height="62" rx="2"/>
      <circle cx="57" cy="39" r="26"/><circle cx="57" cy="39" r="17" fill="url(#h)"/><circle cx="57" cy="39" r="6"/>
      <path d="M16 19h8m-8 8h8m-8 8h8m66 8h8m-8 8h8m-8 8h8M23 78v8h68v-8"/></g></defs>
      <use href="#node" x="14" y="29"/><use href="#node" x="352" y="29"/>
      <path d="M128 62h61l-7-6m7 6-7 6M352 62h-61l7-6m-7 6 7 6M189 82h-61l7-6m-7 6 7 6M291 82h61l-7-6m7 6-7 6"/>
      <rect x="190" y="18" width="100" height="101" rx="5"/><path d="M201 28h78v81h-78zM201 47h78m-78 20h78m-78 20h78M221 28v81"/>
      <path d="M228 37h41m-41 20h32m-32 20h36m-36 20h29M207 37h8m-8 20h8m-8 20h8m-8 20h8"/>`,
  ],
  infrastructure: [
    ['I/O','CPU','RAM'],
    `<rect x="10" y="12" width="460" height="109" rx="5"/><rect x="26" y="25" width="93" height="82" rx="3"/>
      <path d="M36 35h72v24H36zM36 71h72v24H36zM42 41h60v12H42zM42 77h60v12H42z" fill="url(#h)"/>
      <rect x="198" y="24" width="84" height="84" rx="5"/><rect x="208" y="34" width="64" height="64" rx="2" fill="url(#h)"/>
      <circle cx="216" cy="42" r="3"/><path d="${Array.from({length:8},(_,i) => `M${212+8*i} 16v8m0 84v8M190 ${38+8*i}h8m84 0h8`).join('')}"/>
      <path d="M119 41h29l21 21h21M119 49h26l21 21h24M119 83h24l21-21M290 54h29l15-15h20M290 62h32l15-15h17M290 78h34l13 13h17"/>
      ${[354,382,410,438].map(x => `<rect x="${x}" y="25" width="18" height="82" rx="2"/><path d="M${x+5} 32h8v68h-8z" fill="url(#h)"/>`).join('')}`,
  ],
  community: [
    ['POST','REPLY','VOTE'],
    `<path d="M17 25h108v64H74l-21 17V89H17zM30 41h81M30 56h81M30 71h47"/>
    <path d="M186 43h108v62h-28v15l-19-15h-61zM201 59h77M201 74h43M201 89h77" fill="url(#h)"/>
    <path d="M125 49h32v29h29M294 79h42V49h31"/>
    <circle cx="409" cy="49" r="42"/><path d="M387 52l22-22 22 22h-14v17h-16V52z" fill="url(#h)"/>`,
  ],
  transparency: [
    ['SOURCE','SCHEMA','EXPORT'],
    `<path d="M23 19h76l20 20v76H23zM99 19v20h20M34 45h53M34 58h73M34 71h73M34 84h54M34 97h60"/>
      <path d="M119 66h61l-7-6m7 6-7 6M300 66h42l-7-6m7 6-7 6"/>
      <path d="M180 21h120v92H180zM180 44h120m-120 23h120m-120 23h120M210 21v92m55-92v92"/>
      <path d="M180 21h120v23H180zM180 44h30v69h-30z" fill="url(#h)"/>
      <circle cx="398" cy="58" r="42"/><circle cx="398" cy="58" r="35"/><path d="M425 90l29 29 9-9-29-29z" fill="url(#h)"/>
      <path d="M390 40h-6v10l-6 8 6 8v10h6M406 40h6v10l6 8-6 8v10h-6M394 70l8-24"/>`,
  ],
};

function drawing(section) {
  if (section === 'overview') return overview;
  const [labels, illustration] = plates[({listening:'community',adoption:'web',ecosystem:'network',audience:'web',bots:'infrastructure',acquisition:'github'})[section] ?? section];
  return `<svg class="obs-drawing" viewBox="0 0 480 156" fill="none" stroke="currentColor" aria-hidden="true">
    <defs><pattern id="h" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5 5 0" opacity=".55"/></pattern></defs>
    <path d="M0 68h480M71 4v127M240 4v127M409 4v127" opacity=".35" stroke-dasharray="6 3 1 3"/>
    ${illustration}
    <path d="M0 131h480M12 126v10m118-10v10m50-10v10m120-10v10m50-10v10m118-10v10"/>
    <g stroke="none" fill="currentColor" font-size="12" font-family="monospace" text-anchor="middle">
      ${labels.map((label,i) => `<text x="${71+i*169}" y="151">0${i+1} / ${label}</text>`).join('')}
    </g></svg>`;
}

function chart(rows, label, t, number) {
  // Position independent samples by timestamp. Never join or zero-fill a missing interval.
  const values = rows.filter(r => Number.isFinite(r.value) && Number.isFinite(r.start)).sort((a,b) => a.start-b.start);
  if (values.length < 2) return '';
  const first = values[0].start, last = values.at(-1).start;
  if (first === last) return '';
  const max = values[0].metric === 'network_availability' ? 100 : Math.max(...values.map(r => r.value)) || 1;
  const stamp = ms => `<time datetime="${new Date(ms).toISOString()}">${time(ms).slice(0,10)}<br>${time(ms).slice(11)} UTC</time>`;
  return `<figure><figcaption>${label} · ${t.chart}</figcaption>
    <div class="obs-trace"><div class="obs-scale"><span>${number(max)}</span><span>${number(max/2)}</span><span>0</span></div>
    <svg viewBox="0 0 600 130" role="img" aria-label="${label} · ${t.chart}" stroke="currentColor" fill="none">
      <path d="M6 6H594M6 35H594M6 64H594M6 93H594M153 6V122M300 6V122M447 6V122" stroke-dasharray="2 4" opacity=".55"/>
      <path d="M6 6V122H594V6"/>
      <g stroke="var(--accent)" fill="var(--accent)">${values.map(r => {
        const x = (6+588*(r.start-first)/(last-first)).toFixed(2);
        const y = (122-116*r.value/max).toFixed(2);
        return `<path d="M${x} 122V${y}"/><circle cx="${x}" cy="${y}" r="2"><title>${time(r.start)} · ${r.value}</title></circle>`;
      }).join('')}</g>
    </svg><div class="obs-axis">${stamp(first)}${stamp(last)}</div></div></figure>`;
}

export function renderObservatory({lang, url, snapshot: data, invalidFilters}) {
  const section = url.searchParams.get('section');
  const t = copy[lang], name = t.sections[sections.indexOf(section)];
  const docs = 'https://dottape.dev' + localPath(lang);
  const api = (url.hostname === 'localhost' || url.hostname === '127.0.0.1' ? '/stats' : '') + reportQuery(url);
  const intro = `<div class="dt-spread portal-hero"><div><p class="dt-kicker dt-hatched" lang="en">Open Analytics · Observatory</p>
    <h1>${name}</h1><p class="portal-lead">${t.leads[section] ?? t.intro}</p></div>${drawing(section)}</div>${navigation(lang,section)}`;
  if (invalidFilters) {
    const [message,reset] = {
      en:['These filters cannot be combined.','Reset filters'],
      it:['Questi filtri non sono compatibili.','Ripristina filtri'],
      fr:['Ces filtres sont incompatibles.','Réinitialiser les filtres'],
      es:['Estos filtros son incompatibles.','Restablecer filtros'],
    }[lang];
    return `<div class="obs">${intro}<p role="status">${message} <a href="?section=${escape(section)}">${reset}</a></p></div>`;
  }
  if (!data) return `<div class="obs">${intro}<p role="status">${t.failure}</p></div>`;
  const {properties, metrics, sources, health, incidents, rows, limitations} = data;
  const property = id => escape(properties.find(p => p.id === id)?.name ?? id);
  const source = id => escape(sources.find(s => s.id === id)?.name ?? id);
  const state = id => escape(Object.hasOwn(t.availability,id) ? t.availability[id] : id);
  const number = new Intl.NumberFormat(lang,{maximumFractionDigits:2}).format;
  const period = t.periods[periods.indexOf(data.period)] ?? t.all;
  const select = (key, title, choices) => `<label>${title}<select name="${key}" class="dt-select">${choices.map(([id,text]) =>
    `<option value="${escape(id)}"${url.searchParams.get(key) === id ? ' selected' : ''}>${escape(text)}</option>`).join('')}</select></label>`;
  let index = 0;
  const heading = title => `<h2 class="dt-section-title"><span class="dt-index">${String(++index).padStart(2,'0')}</span>${title}</h2>`;
  const grains = intervals.map((id,i) => [id,t.granularity[i]])
    .filter(([id]) => !data.granularities || data.granularities.includes(id));
  const ui = controls(lang), chosen = url.searchParams.get('metric'), scope = url.searchParams.get('property');
  const filters = section === 'community' ? '' : `<details class="obs-filters"${chosen || scope || url.searchParams.has('source') ? ' open' : ''}><summary>${ui.filters}</summary><form method="get"><input type="hidden" name="section" value="${section}">
    <input type="hidden" name="period" value="${escape(data.period)}">
    ${select('property',t.property,[['',t.all], ...properties.map(p => [p.id,p.name])])}
    ${sources.length>1 ? select('source',t.source,[['',t.all], ...sources.map(s=>[s.id,s.name])]) : ''}
    ${select('metric',t.metric,[['',t.all], ...metrics.map(m => [m.id,metricName(m.id,lang)])])}
    ${select('granularity',t.interval,grains)}
    <button>${t.apply}</button></form></details>
    ${chosen || scope || url.searchParams.has('source') ? `<a href="?section=${section}&amp;period=${escape(data.period)}">← ${scope && section==='web' ? ui.compare : ui.all}</a>` : ''}
    <nav class="live-nav" aria-label="${t.period}">${periods.filter(p => data.periods.includes(p)).map(p => {
      const query = new URLSearchParams(api.split('?')[1]);
      query.set('section',section);
      query.delete('granularity');
      query.set('period',p);
      return `<a href="?${escape(query)}"${data.period === p ? ' aria-current="page"' : ''}>${t.periods[periods.indexOf(p)]}</a>`;
    }).join('')}</nav>`;
  const uptime = data.uptime?.length ? `<section>${heading(t.uptime)}<p>${period} · ${t.checks}</p>
    <div class="obs-series">${data.uptime.map(r => `<div><h3>${property(r.property)}</h3>
      <strong>${number(r.percent)} %</strong><p>${number(r.ready)} / ${number(r.samples)} · ${state(r.availability)}</p>
    </div>`).join('')}</div></section>` : '';
  function events() {
    if (!['infrastructure','overview','network'].includes(section)) return '';
    const title = `<h2 class="dt-section-title">${t.incidents}</h2>`;
    if (!incidents.length) return title + `<p>${data.availability === 'available' ? t.none : t.empty}</p>`;
    const active = incidents.filter(e => e.start <= data.generatedAt && (e.end == null || e.end > data.generatedAt));
    const priority = e => !active.includes(e) ? 3 : e.source==='network' ? 0 : e.kind==='maintenance' ? 2 : 1;
    const ordered = [...incidents].sort((a,b) => priority(a)-priority(b) || b.start-a.start);
    const current = ordered.filter(e=>priority(e)<2).slice(0,1).map(e=>`<p><b>${property(e.property)}</b> · ${escape(e.title)}</p>`).join('');
    return title + current + `<details class="obs-events"><summary>${t.active} · ${active.length} / ${incidents.length}</summary>
      <ol>${ordered.map(event => {
        const name = escape(event.title);
        const link = /^https:\/\//.test(event.url) ? `<a href="${escape(event.url)}">${name} ↗</a>` : name;
        const overlaps = event.overlaps?.map(key => {
          const other = incidents.find(e => e.property + '/' + e.id === key);
          return other ? property(other.property) + ' · ' + escape(other.title) : escape(key);
        });
        return `<li><b>${link}</b><p>${property(event.property)} · ${source(event.source ?? '—')} · ${escape(event.status)}</p>
          <p>${time(event.start)} – ${event.end ? time(event.end) : t.ongoing} UTC</p>
          ${overlaps?.length ? `<p>${t.overlap} · ${overlaps.join(' / ')}</p>` : ''}</li>`;
      }).join('')}</ol></details>`;
  }
  const cadence = seconds => seconds % 3600 === 0 ? seconds / 3600 + ' h' : seconds % 60 === 0 ? seconds / 60 + ' min' : seconds + ' s';
  const refreshRates = [...new Set(sources.filter(s=>health.some(h=>h.source===s.id)).map(s=>s.interval))].sort((a,b)=>a-b);
  const freshness = () => heading(t.sources) + table(t.sources,[t.source,t.property,t.frequency,t.collection.check,t.collection.publicData,t.collection.day+' UTC',t.success+' UTC'],
    sources.flatMap(s => {
      const checks = health.filter(h => h.source === s.id);
      if (!checks.length) return [[source(s.id),'—',cadence(s.interval),'—','—','—','—']];
      return checks.map(h => [source(s.id),property(h.property),cadence(s.interval),checkLabel(t,h.checkStatus),state(h.availability),escape(h.reportDay ?? '—'),time(h.lastSuccess)]);
    }));
  const localized = (translation, original) => translation ? escape(translation) : `<span lang="en">${escape(original)}</span>`;
  const description = m => {
    const scale = m.id === 'provider_component_status' ? t.component : m.id === 'provider_status' ? t.status : null;
    const text = localized(localDefinition(m.id,lang),m.description);
    return scale && lang !== 'en' ? text + ' ' + scale.map((label,i) => i + ' ' + label).join(', ') : text;
  };
  const definitions = () => heading(t.definitions) + `<dl>${metrics.map(m =>
    `<dt>${escape(metricName(m.id,lang))} · <code>${escape(m.id)}</code></dt><dd>${description(m)}<br>${source(m.source)} · ${escape(m.unit)} · ${state(m.quality)} · ${escape(m.aggregation)}</dd>`).join('')}</dl>`;

  function series(m) {
    const samples = rows.filter(r => r.metric === m.id);
    if (!samples.length) return '';
    const title = metricName(m.id,lang);
    const status = m.id === 'provider_component_status' ? t.component : m.id === 'provider_status' ? t.status : null;
    const unit = escape(m.unit);
    const label = `${source(m.source)} · ${unit} · ${period}`;
    const readings = new Map();
    for (const row of samples) {
      // Dimension slices may overlap. Show them separately in the exact table.
      if (Object.keys(row.dimensions).length) continue;
      if (!readings.has(row.property)) readings.set(row.property, []);
      readings.get(row.property).push(row);
    }
    const value = (r, format = String) => Number.isFinite(r.value) ? format(r.value) + (status ? ' · ' + (status[r.value] ?? '—') : '') : '—';
    return `<section>${heading(escape(title))}<p>${label} · ${state(m.quality)}</p><p>${description(m)}</p>
      <div class="obs-series">${[...readings].map(([key,points]) => {
        const last = points.reduce((a,b) => a.start > b.start ? a : b);
        return `<div><h3>${property(key)}</h3><strong>${m.id === 'network_verified_at' ? time(last.value) + ' UTC' : value(last,number) + ' ' + unit}</strong>
          <p>${time(last.start)} UTC · ${state(last.availability)}</p>
          ${chart(points,`${escape(title)} · ${property(key)} · ${label} · ${t.granularity[intervals.indexOf(data.granularity)] ?? t.granularity[0]}`,t,number)}</div>`;
      }).join('')}</div>
      <details${readings.size ? '' : ' open'}><summary>${t.details} · ${samples.length}</summary>
      ${table(title,[t.property,t.dimension,t.period+' UTC',t.value+' · '+unit,t.quality,t.coverage,t.state,t.collected+' UTC',t.published+' UTC'],
        samples.map(r => [property(r.property),escape(Object.entries(r.dimensions).map(([k,v]) => k+' = '+v).join(', ') || '—'),
          time(r.start)+' – '+time(r.end),value(r),state(r.quality),Number.isFinite(r.completeness) ? Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:4}).format(r.completeness) : '—',
          state(r.availability),time(r.collectedAt),time(r.publishedAt)]))}</details></section>`;
  }
  function directory() {
    if (section!=='ecosystem' || !data.implementations?.length) return '';
    const [title,project,platform,note,experimental,reported] = {
      en:['Implementation directory','Project','Platform','Participation requires no telemetry. Listing does not certify compatibility.','Experimental','Self-reported'],
      it:['Registro delle implementazioni','Progetto','Piattaforma','La telemetria è facoltativa. La presenza nel registro non certifica la compatibilità.','Sperimentale','Autodichiarata'],
      fr:['Registre des implémentations','Projet','Plateforme','La télémétrie est facultative. Une inscription ne certifie pas la compatibilité.','Expérimentale','Autodéclarée'],
      es:['Registro de implementaciones','Proyecto','Plataforma','La telemetría es opcional. La inclusión en el registro no certifica la compatibilidad.','Experimental','Autodeclarada'],
    }[lang];
    return heading(title)+'<p>'+note+'</p>'+table(title,[project,platform,t.state],data.implementations.map(item=>[
      /^https:\/\//.test(item.url) ? `<a href="${escape(item.url)}">${escape(item.name)} ↗</a>` : escape(item.name),
      escape(item.platforms.join(', ')),item.status==='experimental' ? experimental : item.status==='self-reported' ? reported : escape(item.status)]));
  }
  const transparency = section === 'transparency';
  const network = `<a href="https://network.dottape.dev${localPath(lang)}">${t.current} ↗</a>`;
  const exports = ['json','csv','openmetrics'].map(format =>
    `<a href="${escape(api + (api.includes('?') ? '&' : '?') + 'format=' + format)}">${format === 'openmetrics' ? 'OpenMetrics' : format.toUpperCase()}</a>`).join('');
  const exportLinks = () => `${heading(t.exports)}<nav class="obs-links" aria-label="${t.exports}">${exports}
      <a href="${api.split('/v1/')[0]}/v1/openapi.json">OpenAPI</a>
      <a href="${docs}open-analytics/">${t.method} ↗</a><a href="${docs}privacy/">${t.privacy} ↗</a></nav>`;
  if (section === 'community') {
    const {labels,boards,statuses} = t.community;
    const values = new Map(rows.map(r => [r.metric,r.value]));
    const count = key => {
      const n = values.get('community_'+key);
      return Number.isSafeInteger(n) && n >= 0 ? number(n) : '—';
    };
    const breakdown = (label,group,keys,names) => heading(label) +
      table(label,[label,labels[1]],keys.map((key,i)=>[names[i],count(group+'_'+key)]));
    const [members,answered,unanswered] = {
      en:['Community memberships · lower bound','Posts with public replies','Posts without public replies'],
      it:['Membri della comunità · minimo','Discussioni con risposte pubbliche','Discussioni senza risposte pubbliche'],
      fr:['Membres de la communauté · minimum','Discussions avec réponses publiques','Discussions sans réponse publique'],
      es:['Miembros de la comunidad · mínimo','Debates con respuestas públicas','Debates sin respuestas públicas'],
    }[lang];
    const details = rows.length ? `
      ${heading(labels[0])}
      ${table(labels[0],[t.metric,labels[0],'RFC'],['posts','comments','votes','downvotes'].map((key,i)=>[labels[i+1],count(key),count('rfc_'+key)]))}
      ${data.membershipCheckedAt ? `<p>${members} · <strong>${values.has('community_members') ? count('members') : state('insufficient_data')}</strong> · ${time(data.membershipCheckedAt)} UTC</p>` : ''}
      ${values.has('community_with_replies') ? `<p>${answered} · ${count('with_replies')}<br>${unanswered} · ${count('unanswered')}</p>` : ''}
      <p>${labels[5]} · <strong>${count('changelog')}</strong></p>
      ${breakdown(labels[6],'boards',['rfc','ideas','support','showcase','developers','unstream','dottape'],boards)}
      ${breakdown(labels[7],'statuses',['open','review','planned','progress','done','closed'],statuses)}` : `<p role="status">${t.failure}</p>`;
    return `<div class="obs">${intro}
      <p class="obs-stamp">${t.collected} · ${time(health[0]?.lastSuccess)} UTC · ${state(data.availability)}</p>
      <a href="https://community.dottape.dev/">${labels[8]} ↗</a>
      ${details}<details class="obs-sources"><summary>${ui.sources}</summary>${freshness()}</details>
      ${exportLinks()}</div>`;
  }
  const compact = !transparency && !chosen && !['ecosystem','bots','audience','acquisition','adoption','listening'].includes(section);
  const summary = !compact && !(section==='web' && chosen==='http_top_pages') ? '' :
    section==='github' ? repositories(data,lang,url) : ['network','infrastructure'].includes(section) ?
    operations(data,lang,url) : dashboard(data,lang,url);
  const dailySource = {ecosystem:'accounts',audience:'browser',listening:'events'}[section];
  const checks = health.filter(h=>h.source===dailySource && (!rows.length || h.availability!=='available'));
  const groups = new Map();
  for (const h of checks) {
    const day = h.reportDay ? t.collection.day+' · '+escape(h.reportDay)+' UTC' :
      h.checkStatus==='pending' && Number.isFinite(h.firstCheckAt) ? t.collection.first+' · '+time(h.firstCheckAt)+' UTC' :
      Number.isFinite(h.lastSuccess) ? t.success+' · '+time(h.lastSuccess).slice(0,10)+' UTC' : '';
    const label = [h.checkStatus && t.collection.check+' · '+checkLabel(t,h.checkStatus),
      t.collection.publicData+' · '+state(h.availability),day].filter(Boolean).join('<br>');
    if (!groups.has(label)) groups.set(label,[]);
    groups.get(label).push(property(h.property));
  }
  const coverage = groups.size ? `<aside class="obs-coverage" role="status">
    <strong>${source(dailySource)}</strong>
    <p>${t.collection[dailySource]}</p>
    ${[...groups].map(([label,sites])=>`<p><b>${label}</b><br>${sites.join(' · ')}</p>`).join('')}
    </aside>` : '';
  const content = transparency ? definitions() : rows.length ? metrics.map(series).join('') :
    coverage ? '' : `<p role="status">${t.empty}</p>`;
  const [timeline,core,launch] = {
    en:['Ecosystem milestones', 'DotTape 0.2 core approved for prototypes', 'First Accounts and browser checks in Open Analytics v4'],
    it:['Tappe dell’ecosistema', 'Nucleo DotTape 0.2 approvato per i prototipi', 'Primi controlli di Accounts e dei dati browser in Open Analytics v4'],
    fr:['Dates clés de l’écosystème', 'Noyau DotTape 0.2 approuvé pour les prototypes', 'Premières vérifications des comptes et des données de navigation dans Open Analytics v4'],
    es:['Hitos del ecosistema', 'Núcleo DotTape 0.2 aprobado para prototipos', 'Primeras comprobaciones de cuentas y datos de navegación en Open Analytics v4'],
  }[lang];
  const milestones = data.milestones?.length ? `<aside>${heading(timeline)}<ul>${data.milestones.map(m=>
    `<li><time>${escape(m.date)}</time> UTC · <a href="${docs}${escape(m.path)}">${escape(
      m.id==='prototype-core-0.2' ? core : m.id==='observatory-v4' ? launch : m.title)}</a></li>`).join('')}</ul></aside>` : '';
  const active = incidents.some(e=>e.start<=data.generatedAt && (e.end==null || e.end>data.generatedAt));
  const alert = active ? events() : '';
  const detail = `${rows.length && !transparency ? `<p>${t.latest}</p>` : ''}${content}`;
  const sourcesPanel = `${freshness()}${limitations.length ? heading(t.limits) + `<ul>${limitations.map(text => `<li>${localized(localLimit(text,lang),text)}</li>`).join('')}</ul>` : ''}`;
  return `<div class="obs">${intro}${alert}${transparency ? '' : filters}
    <p class="obs-stamp">${t.generated} · ${time(data.generatedAt)} UTC · ${t.collection.publicData} · ${state(data.availability)}${refreshRates.length===1 && !transparency ? ' · '+t.frequency+' '+cadence(refreshRates[0]) : ''}</p>
    ${section === 'network' ? network : ''}${coverage}${summary}
    ${scope?.startsWith('zone-') ? '' : geography(data,lang,section,chosen || (section==='web' && scope && scope!=='docs' ? 'http_requests' : null))}
    ${compact && rows.length ? `<details class="obs-full"><summary>${ui.series}</summary>${uptime}${detail}</details>` : uptime+detail}
    ${milestones}${directory()}${active ? '' : events()}
    ${transparency ? sourcesPanel : `<details class="obs-sources"><summary>${ui.sources}</summary>${sourcesPanel}</details>`}
    ${exportLinks()}</div>`;
}

export const observatoryCSS = dashboardCSS + operationsCSS + repositoriesCSS + geographyCSS + `
.obs .obs-filters,.obs .obs-full,.obs .obs-sources{margin:1.2rem 0}
.obs .obs-full>summary,.obs .obs-filters>summary,.obs .obs-sources>summary{font:600 .94rem/1.5 var(--mono);padding:1rem 0}
.obs .obs-full>summary:hover,.obs .obs-filters>summary:hover,.obs .obs-sources>summary:hover{color:var(--accent)}
.obs .obs-stamp{font:500 .8rem/1.5 var(--mono);color:var(--soft)}
.obs .obs-coverage{margin:1.5rem 0;padding-inline-start:1rem;border-inline-start:3px solid var(--accent)}
.obs .obs-coverage p+p{overflow-wrap:anywhere;font:500 .85rem/1.7 var(--mono)}
.obs .portal-hero{margin-bottom:1.5rem}

.obs{font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.obs-drawing{width:100%;max-width:34rem;justify-self:end}
.obs-nav,.obs-links{display:flex;flex-wrap:wrap;gap:.45rem 1.5rem;font:600 .92rem/1.45 var(--mono)}
.obs-nav{padding-bottom:1.3rem}
.obs-nav a,.obs-links a{padding:.45rem 0;text-decoration:none}
.obs-nav a:is([aria-current],:hover),.obs-links a:hover{text-decoration:underline;text-decoration-color:var(--accent);text-decoration-thickness:2px;text-underline-offset:.4em}
.obs form{display:flex;flex-wrap:wrap;gap:1rem;align-items:end;border-top:var(--plate-rule);padding:1.25rem 0}
.obs label{flex:1 1 13rem;font:500 .84rem var(--mono);min-width:0}
.obs select,.obs button{display:block;width:100%;margin-top:.45rem;border:1px solid var(--ink);background:var(--paper);padding:.65rem;font:600 1rem var(--sans);min-height:2.9rem}
.obs button{background:var(--ink);color:var(--paper);cursor:pointer;width:auto;padding-inline:1.6rem}
.obs h2{margin:var(--block-space) 0 1rem}
.obs p{margin-block:.65rem;max-width:80ch}
.obs .obs-stamp,.obs figure,.obs-table,.obs summary{font:500 .83rem/1.55 var(--mono)}
.obs-series{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,25rem),1fr));gap:1.5rem;margin-block:1.5rem}
.obs-series>div{min-width:0;border-left:1px solid var(--divider);padding-left:1rem}
.obs-series strong{font:600 clamp(1.45rem,3vw,2.4rem)/1.35 var(--mono);letter-spacing:-.05em}
.obs-series p{color:var(--soft);font-size:.92rem}
.obs-trace{display:grid;grid-template-columns:auto minmax(0,1fr);gap:.35rem .5rem;margin:.75rem 0;font-size:.73rem}
.obs figure svg{display:block;width:100%;height:100%}
.obs-scale{display:flex;flex-direction:column;justify-content:space-between;text-align:right;line-height:1;align-self:stretch}
.obs-axis{grid-column:2;display:flex;justify-content:space-between;gap:.45rem;flex-wrap:wrap}
.obs-axis time:last-child{text-align:right}
.obs-events ol{padding:0 0 0 1.4rem;margin-left:.4rem;border-left:1px solid var(--divider);list-style:circle}
.obs-events li{padding:.75rem 0 .75rem .4rem}
.obs-events li::marker{color:var(--accent)}
.obs-events li p{font:500 .84rem/1.45 var(--mono);margin:.3rem 0}
.obs-table{overflow:auto;max-height:28rem;margin-block:1rem}
.obs table{border-collapse:collapse;width:100%;text-align:left}
.obs th,.obs td{padding:.65rem .8rem;border-bottom:1px solid var(--divider);white-space:nowrap}
.obs thead th{position:sticky;top:0;background:var(--paper);border-top:1px solid var(--ink)}
.obs summary{cursor:pointer;padding:.75rem 0;border-block:1px solid var(--divider)}
.obs dt{font-weight:bold;margin-top:1rem}
.obs dd{max-width:78ch;margin-top:.25rem}
@media(max-width:40rem){.obs-nav{gap:.15rem 1rem}.obs-drawing{max-width:22rem;justify-self:start}.obs form{gap:.65rem}.obs h1{font-size:clamp(2rem,9vw,3rem)}}
`;
