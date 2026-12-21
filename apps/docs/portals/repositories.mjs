import { copy, localDefinition, metricName } from './observatory-labels.mjs';
import { kitIds } from '../observatory/properties.mjs';

const labels = {
  en: {
    kits:'<a href="https://unstream.app/">Unstream</a> developed and maintains the four TapeKits and Account Kit for DotTape. Only public GitHub metrics are available for these kits.',
    title:'Repositories', back:'Compare repositories', activity:'Development activity',
    note:'Views and clones cover published days in the selected period. Unique counts refer only to the date shown. Other figures are the latest readings.',
    scale:'Each bar compares the same measure across repositories.', missing:'No published reading',
    daily:'Unique visitors', cloners:'Unique cloners', views:'Views', open:'Open on GitHub',
    day:'Traffic by completed UTC day', commits:'Commits · 24 h',
  },
  it: {
    kits:'<a href="https://unstream.app/">Unstream</a> ha sviluppato e mantiene i quattro TapeKit e Account Kit per DotTape. Per questi kit mostriamo solo le metriche pubbliche di GitHub.',
    title:'Repository', back:'Confronta i repository', activity:'Attività di sviluppo',
    note:'Visite e clonazioni coprono i giorni pubblicati del periodo. I conteggi unici riguardano solo la data indicata. Gli altri valori sono le ultime letture.',
    scale:'Ogni barra confronta la stessa misura tra repository.', missing:'Nessuna lettura pubblicata',
    daily:'Visitatori unici', cloners:'Utenti unici che hanno clonato', views:'Visite', open:'Apri su GitHub',
    day:'Traffico per giorno UTC completo', commits:'Commit · 24 h',
  },
  fr: {
    kits:'<a href="https://unstream.app/">Unstream</a> a développé et maintient les quatre TapeKit et Account Kit pour DotTape. Seules les mesures publiques de GitHub sont disponibles pour ces kits.',
    title:'Dépôts', back:'Comparer les dépôts', activity:'Activité de développement',
    note:'Les vues et les clonages couvrent les jours publiés de la période. Les décomptes uniques concernent uniquement la date indiquée. Les autres chiffres sont les dernières mesures.',
    scale:'Chaque barre compare la même mesure entre les dépôts.', missing:'Aucune mesure publiée',
    daily:'Visiteurs uniques', cloners:'Utilisateurs uniques ayant cloné', views:'Vues', open:'Ouvrir sur GitHub',
    day:'Trafic par jour UTC complet', commits:'Commits · 24 h',
  },
  es: {
    kits:'<a href="https://unstream.app/">Unstream</a> desarrolló y mantiene los cuatro TapeKit y Account Kit para DotTape. Para estos kits solo se muestran las métricas públicas de GitHub.',
    title:'Repositorios', back:'Comparar repositorios', activity:'Actividad de desarrollo',
    note:'Las vistas y las clonaciones cubren los días publicados del periodo. Los recuentos únicos solo corresponden a la fecha indicada. Las demás cifras son las últimas lecturas.',
    scale:'Cada barra compara la misma medida entre repositorios.', missing:'Sin lecturas publicadas',
    daily:'Visitantes únicos', cloners:'Usuarios únicos que clonaron', views:'Vistas', open:'Abrir en GitHub',
    day:'Tráfico por día UTC completo', commits:'Commits · 24 h',
  },
};
const escape = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const kpis = ['github_stars','github_forks','github_views','github_clones','github_commits','github_contributors'];
const uniques = { github_views:'github_unique_visitors', github_clones:'github_unique_cloners' };
const day = 86400000;
const date = ms => new Date(ms).toISOString().slice(0,10);

function reading(rows,metric,until) {
  const unique = Object.values(uniques).includes(metric.id);
  const sum = metric.id === 'github_views' || metric.id === 'github_clones';
  const samples = rows.filter(r => r.metric === metric.id && !Object.keys(r.dimensions).length &&
    Number.isSafeInteger(r.value) && r.value >= 0 && !['unavailable','missing','suppressed'].includes(r.availability) &&
    (!unique || (r.end-r.start === day && r.start % day === 0)) && (!(sum || unique) || r.end <= until));
  if (!samples.length) return null;
  const last = samples.reduce((a,b) => a.end > b.end ? a : b);
  const value = sum ? samples.reduce((n,r) => n+r.value,0) : last.value;
  const relevant = sum ? samples : [last];
  const state = relevant.some(r => r.availability === 'stale') ? 'stale' :
    relevant.some(r => r.completeness < 1 || r.availability === 'partial') ? 'partial' : last.availability;
  return {value,state,date:date(last.start)};
}

const branch = `<svg viewBox="0 0 52 34" stroke="currentColor" fill="none" aria-hidden="true">
  <path d="M1 22h50M8 22C20 22 17 7 28 7H45" stroke-width="1.5"/>
  <g fill="var(--paper)" stroke-width="1.5"><circle cx="8" cy="22" r="4"/><circle cx="28" cy="22" r="4"/>
    <circle cx="45" cy="7" r="4" fill="var(--accent)"/></g><path d="M8 30h37M8 27v6m37-6v6" opacity=".55"/></svg>`;

function comparison(value,max) {
  const width = max ? 160*value/max : 0;
  return `<svg class="repo-bar" viewBox="0 0 160 12" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 6H160" stroke="var(--divider)" stroke-width="3"/>
    <rect y="3" height="6" width="${width}" fill="var(--accent)"/>
    <path d="M.5 0v12M40 1v3m40-3v3m40-3v3m39.5-4v12" stroke="currentColor"/></svg>`;
}

export function repositories(data,lang,url) {
  const t = labels[lang], common = copy[lang];
  const selected = url.searchParams.get('property'), filter = url.searchParams.get('metric');
  const metrics = data.metrics.filter(m => m.category === 'github' && m.kind !== 'distribution' &&
    (!kitIds.includes(selected) || m.source !== 'github-traffic') && (!filter || filter === m.id));
  if (!metrics.length) return '';
  const period = common.periods[['24h','7d','30d','90d','1y','all'].indexOf(data.period)];
  const number = new Intl.NumberFormat(lang).format;
  const publicMetrics = metrics.some(m => m.source === 'github');
  const repos = data.properties.filter(p => p.category === 'github' && (!selected || selected === p.id) &&
    (publicMetrics || !kitIds.includes(p.id))).map(p => {
    const rows = data.rows.filter(r => r.property === p.id);
    return {...p, readings:Object.fromEntries(metrics.map(m => [m.id,reading(rows,m,data.generatedAt)]))};
  });
  const primary = filter ? [filter] : kpis.filter(id => metrics.some(m => m.id === id));
  const compare = repos.length > 1;
  const maxima = Object.fromEntries(primary.map(id => [id,Math.max(0,...repos.map(r => r.readings[id]?.value ?? 0))]));
  // Keep the same four axes across repositories and put measures with activity first.
  const visible = compare ? [...primary].sort((a,b)=>Number(maxima[b]>0)-Number(maxima[a]>0)).slice(0,4) : primary;
  const href = property => {
    const query = new URLSearchParams({section:'github'});
    if (property) query.set('property',property);
    query.set('period',data.period);
    if (filter) query.set('metric',filter);
    return '?' + escape(query);
  };
  const names = { github_views:t.views, github_commits:t.commits, github_unique_visitors:t.daily, github_unique_cloners:t.cloners };
  function measure(repo,id) {
    const m = metrics.find(item => item.id === id);
    const item = repo.readings[id], unique = repo.readings[uniques[id]];
    const description = localDefinition(id,lang) ?? m.description;
    const label = names[id] ?? metricName(id,lang);
    const daily = Object.values(uniques).includes(id);
    const status = reading => reading.state && reading.state !== 'available' ?
      `<small>${escape(common.availability[reading.state] ?? reading.state)}</small>` : '';
    return `<div class="repo-measure"><dt title="${escape(description)}">${escape(label)}</dt>
      <dd>${item ? `<strong>${number(item.value)}</strong>
        ${status(item)}
        ${daily ? `<small>${item.date} UTC</small>` : ''}
        ${compare && maxima[id] ? comparison(item.value,maxima[id]) : ''}` : `<span title="${t.missing}">—</span>`}
        ${unique ? `<small>${names[uniques[id]]} · <b>${number(unique.value)}</b><br>${unique.date} UTC</small>${status(unique)}` : ''}
      </dd></div>`;
  }
  function panel(repo) {
    const values = Object.values(repo.readings).filter(Boolean);
    const other = selected && !filter ? metrics.filter(m => !primary.includes(m.id) && !Object.values(uniques).includes(m.id)) : [];
    const name = escape(repo.name);
    const link = selected ? name : `<a href="${href(repo.id)}">${name} <span aria-hidden="true">→</span></a>`;
    const publicLink = selected && /^[a-z0-9-]+\/[a-z0-9._-]+$/i.test(repo.name) ?
      `<a href="https://github.com/${name}">${t.open} ↗</a>` : '';
    return `<section class="repo-panel"><h3>${branch}${link}</h3>
      ${!values.length ? `<p>${t.missing}</p>` : ''}
      <dl>${visible.map(id => measure(repo,id)).join('')}</dl>
      ${other.length ? `<h4>${t.activity}</h4><dl>${other.map(m => measure(repo,m.id)).join('')}</dl>` : ''}
      ${publicLink}</section>`;
  }
  const sources = [...new Set(metrics.map(m => data.sources.find(s => s.id === m.source)?.name ?? m.source))];
  const traffic = metrics.some(m => m.source === 'github-traffic');
  return `<section class="repos"><h2 class="dt-section-title"><span class="dt-index">GIT</span>${t.title}<b>${period}</b></h2>
    <p class="repo-meta">${sources.map(escape).join(' · ')}${traffic ? ' · ' + t.day : ''}</p>
    ${traffic || compare ? `<p>${traffic ? t.note : ''}${compare && Object.values(maxima).some(Boolean) ? ' ' + t.scale : ''}</p>` : ''}
    ${repos.some(r => kitIds.includes(r.id)) ? `<p>${t.kits}</p>` : ''}
    ${selected ? `<a class="repo-back" href="${href()}">← ${t.back}</a>` : ''}
    <div class="repo-grid">${repos.map(panel).join('')}</div></section>`;
}

export const repositoriesCSS = `
.repos{margin-bottom:var(--block-space)}
.repo-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));gap:2rem;margin-top:1.55rem}
.repo-panel{min-width:0;border-top:var(--plate-rule);padding-top:1rem}
.repo-panel h3{display:flex;align-items:center;gap:.65rem;overflow-wrap:anywhere;font-size:clamp(1.05rem,1.8vw,1.45rem)}
.repo-panel h3 svg{flex:none;width:2.55rem;height:auto}
.repo-panel h3 a{min-width:0;text-underline-offset:.25em}
.repo-panel h4{margin:1rem 0 0;padding-top:1rem;border-top:1px solid var(--divider)}
.repo-panel dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.25rem 1rem;margin:1.4rem 0}
.repo-panel:only-child dl{grid-template-columns:repeat(auto-fit,minmax(min(100%,9.25rem),1fr))}
.repo-meta,.repo-back,.repo-panel small,.repo-panel>a{font:500 .8rem/1.45 var(--mono)}
.repo-back,.repo-panel>a{display:inline-block;padding-block:.5rem}
.repo-panel .repo-measure dt{font-size:.92rem;margin:0}
.repo-panel .repo-measure dd{margin:.32rem 0 0}
.repo-measure strong,.repo-measure dd>span{font:600 clamp(1.6rem,2.4vw,2.15rem)/1.12 var(--mono);letter-spacing:-.05em}
.repo-measure small{display:block;color:var(--soft);margin-top:.32rem}
.repo-bar{display:block;width:100%;height:.78rem;margin-block:.45rem}
@media(max-width:40rem){.repo-grid{gap:1rem}.repo-panel:only-child dl{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
