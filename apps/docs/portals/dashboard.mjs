import { checkLabel, copy, metricName, localDefinition } from './observatory-labels.mjs';
import { label } from '../../api/observatory/privacy.mjs';

const labels = {
  en:['Network traffic by domain','Includes subdomains and bots. Unique IPs refer to the last complete UTC day available. HTML responses cover the published days.','HTTP entries by host','Published HTML requests per page. Each quarter hour needs at least 10 requests to that page.','Open the full series','Advanced filters','Source status and coverage','All sites','Published data only. Gaps are not zero.','No published pages for this period.','All metrics','Compare sites'],
  it:['Traffico di rete per dominio','Sono inclusi sottodomini e bot. Gli IP unici si riferiscono all’ultimo giorno UTC completo disponibile. Le risposte HTML coprono i giorni pubblicati.','Ingressi HTTP per sito','Richieste HTML pubblicate per pagina. Contiamo solo i quarti d’ora con almeno 10 richieste alla pagina.','Esplora le serie complete','Filtri avanzati','Stato e copertura delle fonti','Tutti i siti','Solo dati pubblicati. Le lacune non valgono zero.','Nessuna pagina pubblicabile per questo periodo.','Tutte le metriche','Confronta i siti'],
  fr:['Trafic réseau par domaine','Sous-domaines et robots inclus. Les IP uniques concernent le dernier jour UTC complet disponible. Les réponses HTML couvrent les journées publiées.','Entrées HTTP par site','Requêtes HTML publiées par page. Seuls les quarts d’heure avec au moins 10 requêtes par page sont comptés.','Explorer les séries complètes','Filtres avancés','État et couverture des sources','Tous les sites','Données publiées uniquement. Une lacune ne vaut pas zéro.','Aucune page publiable pour cette période.','Toutes les mesures','Comparer les sites'],
  es:['Tráfico de red por dominio','Se incluyen subdominios y bots. Las IP únicas corresponden al último día UTC completo disponible. Las respuestas HTML cubren los días publicados.','Entradas HTTP por sitio','Solicitudes HTML publicadas por página. Solo se cuentan los cuartos de hora con al menos 10 solicitudes a la página.','Explorar las series completas','Filtros avanzados','Estado y cobertura de las fuentes','Todos los sitios','Solo datos publicados. Los huecos no equivalen a cero.','No hay páginas publicables en este periodo.','Todas las métricas','Comparar sitios'],
};
export function controls(lang) {
  const [,,,,series,filters,sources,,,,all,compare] = labels[lang];
  return {series,filters,sources,all,compare};
}
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const valid = r => Number.isFinite(r.value) && !Object.keys(r.dimensions).length;
const sum = rows => rows.length ? rows.reduce((a,r)=>a+r.value,0) : null;
const date = ms => new Date(ms).toISOString().slice(0,10);

// Use a common baseline and true sample times. Missing intervals stay blank.
function plot(rows, start, end) {
  const high = Math.max(...rows.map(r=>r.value),1);
  const x = t => Math.max(0,Math.min(300,300*(t-start)/(end-start || 1)));
  return `<svg viewBox="0 0 300 58" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 1H300M0 28H300M0 55H300" stroke="var(--divider)" stroke-dasharray="3 3"/>
    <path d="M0 51v7m75-7v7m75-7v7m75-7v7m75-7v7" stroke="currentColor"/>
    ${rows.map(r=>{
      const height = 50*r.value/high, width = Math.max(.8,(x(r.end)-x(r.start))*.8);
      return `<rect x="${x(r.start).toFixed(2)}" y="${(55-height).toFixed(2)}" width="${width.toFixed(2)}" height="${Math.max(height,1).toFixed(2)}" fill="var(--accent)"><title>${date(r.start)} · ${r.value}</title></rect>`;
    }).join('')}</svg>`;
}

export function dashboard(data,lang,url) {
  const section = url.searchParams.get('section'), metric = url.searchParams.get('metric'), property = url.searchParams.get('property');
  const t = labels[lang], c = copy[lang], number = new Intl.NumberFormat(lang,{maximumFractionDigits:1}).format;
  const name = key => escape(data.properties.find(p=>p.id===key)?.name ?? key);
  const href = (dest, key, id) => {
    const params = new URLSearchParams({section:dest});
    const period = dest==='music' ? ({'24h':'live','1y':'12m','90d':'all'})[data.period] ?? data.period : data.period;
    params.set('period',period);
    if (key) params.set('property',key);
    if (id) params.set('metric',id);
    return '?' + escape(params);
  };
  const series = (id,key) => data.rows.filter(r=>r.metric===id && (!key || r.property===key) && valid(r)).sort((a,b)=>a.start-b.start);
  const heading = title => `<h2 class="dt-section-title">${title}</h2>`;
  const start = data.start || Math.min(...data.rows.map(r=>r.start)), end = data.end ?? data.generatedAt;
  const reading = (id,key,latest=false,dest='web') => {
    const rows = series(id,key), last = rows.at(-1), value = latest ? last?.value : sum(rows);
    const quality = last && ['estimated','sampled'].includes(last.quality) ? c.availability[last.quality]+' · ' : '';
    return `<a class="pulse" href="${href(dest,key,id)}"><span>${metricName(id,lang)}&nbsp;↗</span>
      <strong>${value == null ? '—' : number(value)}</strong>
      ${last ? plot(rows,start,end) : ''}<small>${quality}${last ? (latest || date(rows[0].start)===date(last.end-1) ? date(last.start)+' UTC' : date(rows[0].start)+' – '+date(last.end-1)) : c.availability.insufficient_data}</small></a>`;
  };
  const rank = (items,limit=items.length) => {
    items.sort((a,b)=>b.value-a.value);
    const max = items[0]?.value || 1;
    return `<ol class="dash-rank">${items.slice(0,limit).map(item=>`<li><a href="${item.href}"><span>${item.name}</span>
      <svg viewBox="0 0 300 15" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 7.5H300" stroke="var(--divider)"/><rect y="2" width="${300*item.value/max}" height="11" fill="var(--accent)"/>
      <path d="M75 0v15m75-15v15m75-15v15" stroke="var(--paper)"/></svg>
      <b>${number(item.value)}</b></a></li>`).join('')}</ol>`;
  };
  const bySite = (id,dest,latest=false) => data.properties.flatMap(p=>{
    const rows = series(id,p.id);
    return rows.length ? [{name:name(p.id),value:latest ? rows.at(-1).value : sum(rows),href:href(dest,p.id)}] : [];
  });
  if (section==='overview' && !metric) {
    const panel = (dest,i,body) => `<section>${heading(`<a href="${href(dest)}">${c.sections[i]} →</a>`)}${body || '<p>'+c.availability.insufficient_data+'</p>'}</section>`;
    const list = (items,caption) => items.length ? '<p>'+caption+'</p>'+rank(items,4) : '';
    const music = ['music_listens','music_downloads'].flatMap(id=>series(id).map(r=>({name:metricName(id,lang),value:r.value,href:href('music')})));
    const ready = series('network_ready','network').at(-1)?.value, nodes = series('network_nodes','network').at(-1)?.value;
    const gauge = (n,total) => `<svg class="dash-meter" aria-hidden="true" viewBox="0 0 200 12" preserveAspectRatio="none">
      <path d="M0 6H200" stroke="var(--divider)" stroke-width="8"/>
      <rect y="2" width="${200*n/total}" height="8" fill="var(--accent)"/>
      <path d="M20 0v12m20-12v12m20-12v12m20-12v12m20-12v12m20-12v12m20-12v12m20-12v12m20-12v12" stroke="var(--paper)"/></svg>`;
    const network = nodes && Number.isFinite(ready) ? `<p>${metricName('network_ready',lang)}</p><strong>${ready} / ${nodes}</strong>${gauge(ready,nodes)}` : '';
    const sources = [...new Set(data.health.map(h=>h.source))];
    const health = sources.map(id=>{
      const checks = data.health.filter(h=>h.source===id);
      const successes = checks.filter(h=>h.checkStatus==='succeeded').length;
      const status = checks.every(h=>h.checkStatus===checks[0].checkStatus) ? checkLabel(c,checks[0].checkStatus) : c.availability.partial;
      const publication = checks.every(h=>h.availability===checks[0].availability) ? checks[0].availability : 'partial';
      return `<tr><th scope="row">${escape(data.sources.find(s=>s.id===id)?.name ?? id)}</th>
        <td>${successes ? c.collection.succeeded+' '+successes+'/'+checks.length : status}</td>
        <td>${c.availability[publication] ?? '—'}</td></tr>`;
    });
    const stocks = [['accounts_registered','accounts'],['catalog_public_tapes','catalog']]
      .filter(([id,key])=>series(id,key).length).map(([id,key])=>reading(id,key,true,'ecosystem')).join('');
    const completed=series('tape_completed','opt-in').length ? reading('tape_completed','opt-in',false,'listening') : '';
    const exports=series('tape_export_succeeded','opt-in').length ? reading('tape_export_succeeded','opt-in',false,'adoption') : '';
    const audience = bySite('browser_visits','audience');
    return `<div class="dash-panels">
      ${completed ? panel('listening',13,completed) : ''}
      ${exports ? panel('adoption',12,exports) : ''}
      ${stocks ? panel('ecosystem',8,stocks) : ''}
      ${audience.length ? panel('audience',9,list(audience,metricName('browser_visits',lang)+' · '+c.availability.sampled)) : ''}
      ${panel('music',1,list(music,c.sections[1]+' · '+t[8]))}
      ${panel('network',4,network)}
      ${panel('web',2,list(bySite('http_visits','web'),t[2]+' · '+c.availability.sampled))}
      ${panel('github',3,list(bySite('github_views','github'),metricName('github_views',lang)))}
      ${panel('infrastructure',5,list(bySite('worker_errors','infrastructure'),metricName('worker_errors',lang)))}
      ${panel('transparency',6,health.length ? `<table class="dash-health"><thead><tr>
        <th scope="col">${c.source}</th><th scope="col">${c.collection.check}</th><th scope="col">${c.collection.publicData}</th>
        </tr></thead><tbody>${health.join('')}</tbody></table>` : '')}
    </div>`;
  }
  if (section!=='web') return '';
  const zones = data.properties.filter(p=>p.id.startsWith('zone-') && (!property || p.id===property));
  const audience = !metric && zones.length ? `${heading(t[0])}<p>${t[1]}</p><div class="dash-panels">${zones.map(p=>
    `<section class="zone"><h3><a href="${href('web',p.id)}">${name(p.id).split(' ')[0]} →</a></h3>
      <div>${reading('zone_unique_visitors',p.id,true)}${reading('zone_page_views',p.id)}</div></section>`).join('')}</div>` : '';
  if (property?.startsWith('zone-')) return audience;
  const pages = new Map();
  for (const r of data.rows) {
    if (r.metric!=='http_top_pages' || !Number.isFinite(r.value) || !label('page',r.dimensions.page)) continue;
    const key = r.property+'|'+r.dimensions.page;
    if (!pages.has(key)) pages.set(key,{name:(property ? '' : name(r.property))+escape(r.dimensions.page),href:href('web',r.property,'http_top_pages'),value:0});
    pages.get(key).value += r.value;
  }
  const top = !metric || metric==='http_top_pages' ? `${heading(metricName('http_top_pages',lang))}<p>${t[3]}</p>
    ${pages.size ? rank([...pages.values()],metric ? pages.size : 8) : '<p>'+t[9]+'</p>'}` : '';
  const visits = bySite('http_visits','web');
  const comparison = !metric && !property && visits.length ? heading(t[2])+'<p>'+c.availability.sampled+'</p>'+rank(visits) : '';
  const host = !metric && property ? `<div class="dash-panels">${['http_visits','http_requests'].map(id=>reading(id,property)).join('')}</div>` : '';
  const embed = !metric && (!property || property==='player') && series('http_embed_requests','player').length ?
    `<section class="dash-embed">${reading('http_embed_requests','player')}<p>${escape(localDefinition('http_embed_requests',lang) ?? data.metrics.find(m=>m.id==='http_embed_requests')?.description ?? '')}</p></section>` : '';
  return audience+host+comparison+top+embed;
}

export const dashboardCSS = `
.dash-panels{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem clamp(1.25rem,4vw,4rem)}
.dash-panels>section{min-width:0}
.dash-meter{display:block;width:100%;height:1.1rem}
.obs .dash-health{table-layout:fixed;font:500 .8rem/1.45 var(--mono)}
.obs .dash-health :is(th,td){white-space:normal;overflow-wrap:anywhere;padding:.5rem .25rem;vertical-align:top}
.obs .dash-health th:first-child{width:38%;padding-left:0}
.obs .dash-health :is(th,td):last-child{width:35%;padding-right:0;font-family:var(--sans);hyphens:auto}
.obs .dash-health td:nth-child(2){text-wrap:balance}
.zone h3{margin:1rem 0;padding:.6rem 0;border-bottom:1px solid var(--ink);font:600 1.15rem var(--mono)}
.zone>div,.dash-embed{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
.dash-embed{margin:2rem 0;align-items:center}
.pulse{display:flex;flex-direction:column;justify-content:space-between;font:500 .9rem/1.35 var(--mono);text-decoration:none;padding-block:.5rem;min-width:0}
.zone .pulse>span{min-height:2.7em;text-wrap:balance}
.pulse:hover span,.dash-rank a:hover span{text-decoration:underline}
.pulse strong,.dash-panels>section>strong{font:600 clamp(2rem,4vw,3rem)/1.3 var(--mono);letter-spacing:-.06em}
.pulse small{min-height:2.7em;text-wrap:balance;font-size:.77rem;color:var(--soft);margin-top:.4rem}
.pulse svg{width:100%;height:4.2rem}
.dash-rank{margin:1rem 0;list-style:decimal-leading-zero;padding-left:2.1rem}
.dash-rank li::marker{font:.83rem var(--mono);color:var(--soft)}
.dash-rank a{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr) minmax(3rem,auto);align-items:center;gap:1rem;text-decoration:none;padding:.75rem 0;border-bottom:1px solid var(--divider);font:500 .94rem/1.4 var(--mono)}
.dash-rank svg{width:100%;height:1rem}
.dash-rank b{text-align:right}
.obs .dash-panels h2{margin-top:1.5rem}
.obs .dash-panels h2 a{text-decoration:none}
@media(max-width:52rem){.dash-panels,.dash-embed{grid-template-columns:minmax(0,1fr)}.dash-rank a{gap:.5rem;grid-template-columns:minmax(0,2fr) minmax(0,1fr) auto;font-size:.84rem}}
`;
