import { label } from '../../api/observatory/privacy.mjs';
import { paths } from './world.mjs';
import { copy, localDefinition, metricName } from './observatory-labels.mjs';

const labels = {
  en: {
    web:'View completed UTC days over 7 days', github:'Check the latest rankings over 7 days',
    map:'Requests by country', domains:'Referring domains', country:'Country', domain:'Domain',
    total:'Published count', share:'Share shown', unknown:'No published count', uncharted:'Table only',
    coverage:'Partial coverage. Shares use only published counts. Small groups are withheld for privacy.',
    empty:'No counts published for this selection. The source may have no breakdown or the groups may be below the publication threshold.',
    rolling:'Latest published 14-day count per repository and domain. Overlapping windows are counted once.',
    scale:'Linear shading relative to the highest mapped count', bars:'Bars relative to the largest published count',
    requests:'Requests', views:'Views',
  },
  it: {
    web:'Vedi i giorni UTC completi degli ultimi 7 giorni', github:'Consulta le ultime classifiche disponibili negli ultimi 7 giorni',
    map:'Richieste per paese', domains:'Domini di provenienza', country:'Paese', domain:'Dominio',
    total:'Conteggio pubblicato', share:'Quota visibile', unknown:'Conteggio non pubblicato', uncharted:'Solo in tabella',
    coverage:'Copertura parziale. Le quote considerano solo i conteggi pubblicati. I gruppi piccoli sono omessi per tutelare la riservatezza.',
    empty:'Nessun conteggio pubblicato per questa selezione. La fonte potrebbe non fornire il dettaglio o i gruppi potrebbero essere sotto la soglia di pubblicazione.',
    rolling:'Ultimo conteggio pubblicato su 14 giorni per repository e dominio. Gli intervalli sovrapposti si contano una volta sola.',
    scale:'Intensità lineare rispetto al conteggio massimo sulla mappa', bars:'Barre in proporzione al conteggio pubblicato più alto',
    requests:'Richieste', views:'Visualizzazioni',
  },
  fr: {
    web:'Voir les jours UTC complets sur 7 jours', github:'Consulter les derniers classements disponibles sur 7 jours',
    map:'Requêtes par pays', domains:'Domaines référents', country:'Pays', domain:'Domaine',
    total:'Décompte publié', share:'Part visible', unknown:'Aucun décompte publié', uncharted:'Tableau uniquement',
    coverage:'Couverture partielle. Les parts reposent sur les seuls décomptes publiés. Les petits groupes sont masqués pour préserver la confidentialité.',
    empty:'Aucun décompte publié pour cette sélection. La source peut ne pas fournir de répartition ou les groupes peuvent être sous le seuil de publication.',
    rolling:'Dernier décompte publié sur 14 jours par dépôt et domaine. Les périodes qui se chevauchent sont comptées une seule fois.',
    scale:'Intensité linéaire par rapport au maximum cartographié', bars:'Barres proportionnelles au décompte publié le plus élevé',
    requests:'Requêtes', views:'Vues',
  },
  es: {
    web:'Ver los días UTC completos de los últimos 7 días', github:'Consultar las últimas clasificaciones disponibles de los últimos 7 días',
    map:'Solicitudes por país', domains:'Dominios de origen', country:'País', domain:'Dominio',
    total:'Recuento publicado', share:'Proporción visible', unknown:'Sin recuento publicado', uncharted:'Solo en la tabla',
    coverage:'Cobertura parcial. Las proporciones solo incluyen recuentos publicados. Se omiten los grupos pequeños para proteger la privacidad.',
    empty:'No hay recuentos publicados para esta selección. Puede que la fuente no ofrezca el desglose o los grupos estén por debajo del umbral de publicación.',
    rolling:'Último recuento publicado de 14 días por repositorio y dominio. Los intervalos solapados se cuentan una sola vez.',
    scale:'Intensidad lineal respecto al máximo del mapa', bars:'Barras proporcionales al mayor recuento publicado',
    requests:'Solicitudes', views:'Vistas',
  },
};
const escape = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

// A country and a referrer are independent public breakdowns, never a joint distribution.
function aggregate(rows, metric, dimension) {
  const sums = new Map(), latest = new Map();
  for (const row of rows) {
    if (row.metric !== metric || !Number.isFinite(row.value) || row.value < 0 ||
        ['suppressed','unavailable','missing'].includes(row.availability)) continue;
    const key = row.dimensions?.[dimension];
    if (typeof key !== 'string' || Object.keys(row.dimensions).length !== 1) continue;
    if (label(dimension,key) !== key) continue;
    if (metric === 'web_referrals' && (key === 'dottape.dev' || key.endsWith('.dottape.dev'))) continue;
    if (metric === 'github_referrer_views') {
      const pair = row.property + '/' + key;
      const previous = latest.get(pair);
      if (previous && (previous.end > row.end || (previous.end === row.end && previous.publishedAt >= row.publishedAt))) continue;
      latest.set(pair,row);
      sums.set(key,(sums.get(key) ?? 0) - (previous?.value ?? 0));
    }
    sums.set(key,(sums.get(key) ?? 0) + row.value);
  }
  return [...sums].sort(([a,x],[b,y]) => y-x || a.localeCompare(b));
}

function world(entries, name, t, number, caption) {
  const values = new Map(entries);
  const max = entries.find(([key]) => Object.hasOwn(paths,key))?.[1] ?? 0;
  const land = Object.entries(paths).map(([code,d]) => {
    const value = values.get(code);
    if (value === undefined) return `<path d="${d}"/>`;
    const opacity = max ? value/max : 0;
    return `<path id="geo-${code}" d="${d}" fill="var(--accent)" fill-opacity="${opacity}" stroke="var(--ink)">
      <title>${escape(name(code))} · ${number(value)}</title></path>`;
  }).join('');
  const longitude = Array.from({length:11},(_,i) => `M${(i+1)*60} 0v360`).join('');
  const latitude = Array.from({length:5},(_,i) => `M0 ${(i+1)*60}h720`).join('');
  return `<figure class="geo-world">
    <svg viewBox="-30 -20 780 400" role="img" aria-label="${escape(caption)}" fill="none" stroke="currentColor">
      <defs><pattern id="geo-hatch" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5 5 0" opacity=".35"/></pattern></defs>
      <path d="${longitude}${latitude}" stroke-dasharray="2 4" opacity=".28"/>
      <path d="M360 -8v376M-8 180h736" stroke-dasharray="8 3 2 3" opacity=".55"/>
      <g fill="url(#geo-hatch)" stroke="var(--soft)" stroke-width=".65" stroke-linejoin="round" fill-rule="evenodd">${land}</g>
      <rect width="720" height="360"/>
      <path d="M-9 0H9M0 -9V9M711 0h18m-9-9V9M-9 360H9m-9-9v18M711 360h18m-9-9v18"/>
      <g stroke="none" fill="currentColor" font-family="monospace" font-size="13" text-anchor="middle">
        <text x="120" y="-6">−120°</text><text x="360" y="-6">0°</text><text x="600" y="-6">120°</text>
        <text x="-16" y="65">60°</text><text x="-16" y="185">0°</text><text x="-16" y="305">−60°</text>
        <text x="120" y="376">−120°</text><text x="360" y="376">0°</text><text x="600" y="376">120°</text>
      </g>
    </svg>
    <figcaption><span class="geo-no-data">${t.unknown}</span>
      ${entries.length && max > 0 ? `<span class="geo-key">0 <i></i> ${number(max)}</span><span>${t.scale}</span>` : ''}</figcaption>
  </figure>`;
}

export function geography(data, lang, section, selected) {
  if (section === 'acquisition') return geography(data,lang,'web',selected || 'web_referrals') +
    geography(data,lang,'github',selected || 'github_referrer_views');
  if (section !== 'web' && section !== 'github') return '';
  const t = labels[lang], common = copy[lang];
  const number = new Intl.NumberFormat(lang,{maximumFractionDigits:20}).format;
  const percent = new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:2}).format;
  const period = common.periods[['24h','7d','30d','90d','1y','all'].indexOf(data.period)] ?? data.period;
  const regions = new Intl.DisplayNames(lang,{type:'region'});
  const name = key => regions.of(key) ?? key;
  const source = id => data.sources.find(s => s.id === id)?.name ?? id;

  function breakdown(id, dimension) {
    const metric = data.metrics.find(m => m.id === id);
    if (!metric || (selected && id !== selected)) return '';
    const countries = dimension === 'country';
    const title = countries ? t.map : t.domains;
    const entries = aggregate(data.rows,id,dimension);
    const total = entries.reduce((sum,[,value]) => sum + value,0);
    const max = entries[0]?.[1] ?? 0;
    const unit = t[metric.unit] ?? metric.unit;
    const caption = [...new Set([title, metricName(id,lang), source(metric.source), period, unit])].join(' · ');
    const definition = localDefinition(id,lang);
    const description = definition ? escape(definition) : `<span lang="en">${escape(metric.description)}</span>`;
    const quality = [...new Set(data.rows.filter(r => r.metric === id && r.dimensions?.[dimension]).map(r => r.quality ?? metric.quality))];
    const closedDays = !countries && data.period === '24h' ?
      `<p><a href="?section=${section}&amp;metric=${id}&amp;period=7d">${t[section]} →</a></p>` : '';
    const table = `<div class="geo-scroll" tabindex="0" role="region" aria-label="${escape(caption)}">
      <table aria-label="${escape(caption)}"><thead><tr><th scope="col">${countries ? t.country : t.domain}</th>
      <th scope="col">${escape(unit)}</th><th scope="col">${t.share}</th></tr></thead>
      <tbody>${entries.map(([key,value]) => {
        const label = countries ? escape(name(key)) + ' · ' + key : escape(key);
        const country = Object.hasOwn(paths,key) ? `<a href="#geo-${key}">${label}</a>` : `${label} <small>(${t.uncharted})</small>`;
        const domain = `${label}<svg viewBox="0 0 300 10" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 5H300" stroke="var(--divider)" stroke-width="2"/>
          <rect y="1" width="${max ? value/max*300 : 0}" height="8" fill="var(--accent)"/>
          <path d="M75 0v10m75-10v10m75-10v10" stroke="var(--paper)"/></svg>`;
        return `<tr><th scope="row">${countries ? country : domain}</th><td>${number(value)}</td><td>${total ? percent(value/total) : '—'}</td></tr>`;
      }).join('')}</tbody></table></div>`;
    return `<section class="geo"><h2 class="dt-section-title"><span class="dt-index">${countries ? 'ISO' : 'DNS'}</span>${title}</h2>
      <p class="geo-meta">${escape(caption)}${quality.map(key => ' · ' + escape(common.availability[key] ?? key)).join('')}</p>
      <p>${description}</p>${closedDays}${section === 'github' ? `<p>${t.rolling}</p>` : ''}
      <div class="${countries ? 'geo-grid' : 'geo-domains'}">
        ${countries ? world(entries,name,t,number,caption) : ''}
        <div>${entries.length ? `<p class="geo-summary">${t.total} · <strong>${number(total)}</strong> ${escape(unit)}</p>
          <p>${t.coverage}</p>${countries ? '' : `<p class="geo-meta">${t.bars}</p>`}${table}` :
          `<p class="geo-empty">${t.empty}</p>`}</div>
      </div></section>`;
  }

  if (section === 'github') return breakdown('github_referrer_views','referrer');
  return breakdown('http_requests','country') + breakdown('web_referrals','referrer');
}

export const geographyCSS = `
.geo-grid{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(20rem,1fr);align-items:start;gap:clamp(1.25rem,3vw,3rem);margin-top:1.6rem}
.geo-meta,.geo-scroll,.geo-summary{font:500 .83rem/1.5 var(--mono);font-variant-numeric:tabular-nums}
.obs .geo-world svg{display:block;width:100%;height:auto}
.geo-world path[id]{scroll-margin-top:6rem}
.geo-world path[id]:is(:hover,:target){stroke:var(--ink);stroke-width:2.8;fill:var(--accent);fill-opacity:1}
.geo-world figcaption,.geo-no-data,.geo-key{display:flex;align-items:center;gap:.45rem}
.geo-world figcaption{flex-wrap:wrap;column-gap:1.4rem;margin-top:.85rem}
.geo-no-data:before,.geo-key i{content:'';height:.85rem;border:1px solid var(--soft)}
.geo-no-data:before{width:1.4rem;background:repeating-linear-gradient(135deg,transparent 0 3px,var(--soft) 3px 4px)}
.geo-key i{width:6rem;background:linear-gradient(to right,var(--paper),var(--accent))}
.geo-summary strong{font-size:1.4rem;letter-spacing:-.05em}
.geo-scroll{overflow:auto;max-height:23rem;max-width:100%;margin-top:1rem}
.geo .geo-scroll :is(th,td){padding:.55rem .4rem}
.geo-scroll th:first-child{white-space:normal;overflow-wrap:anywhere;width:55%}
.geo-scroll :is(th:not(:first-child),td){text-align:right}
.geo-scroll tbody tr:is(:hover,:focus-within){background:var(--divider)}
.geo-scroll tbody a{display:inline-block;padding:.25rem 0}
.geo-scroll tbody svg{display:block;width:100%;height:.65rem;margin-top:.45rem}
.geo-domains .geo-scroll{max-height:28rem}
@media(max-width:60rem){.geo-grid{grid-template-columns:minmax(0,1fr)}}
@media(max-width:32rem){.geo-scroll{font-size:.77rem}.geo .geo-scroll :is(th,td){padding:.6rem .25rem}.geo-scroll thead th{white-space:normal}}
`;
