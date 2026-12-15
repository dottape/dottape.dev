import { copy, metricName } from './observatory-labels.mjs';

const labels = {
  en: {
    network:'Completed checks only. Short orange bars indicate reduced availability. Gaps mean no check. Both nodes use Cloudflare.',
    providers:'Last reported status per interval. Orange marks a warning or maintenance. Gaps mean no report.',
    workers:'Published intervals only. Each column has its own scale. Cloudflare may sample traffic.',
  },
  it: {
    network:'Solo controlli completati. Le barre arancioni più corte segnalano disponibilità ridotta. Gli spazi vuoti indicano controlli mancanti. Entrambi i nodi usano Cloudflare.',
    providers:'Ultimo stato segnalato per intervallo. L’arancione indica un avviso o una manutenzione. Gli spazi vuoti indicano dati mancanti.',
    workers:'Solo intervalli pubblicati. Ogni colonna ha una scala propria. Cloudflare può campionare il traffico.',
  },
  fr: {
    network:'Contrôles terminés uniquement. Les barres orange plus courtes indiquent une disponibilité réduite. Les blancs indiquent des contrôles manquants. Les deux nœuds utilisent Cloudflare.',
    providers:'Dernier état signalé par intervalle. En orange, alerte ou maintenance. Les blancs indiquent une absence de rapport.',
    workers:'Intervalles publiés uniquement. Chaque colonne a sa propre échelle. Cloudflare peut échantillonner le trafic.',
  },
  es: {
    network:'Solo comprobaciones completadas. Las barras naranjas más cortas indican menor disponibilidad. Los huecos indican comprobaciones ausentes. Ambos nodos usan Cloudflare.',
    providers:'Último estado comunicado por intervalo. El naranja indica una alerta o mantenimiento. Los huecos indican datos ausentes.',
    workers:'Solo intervalos publicados. Cada columna tiene su propia escala. Cloudflare puede muestrear el tráfico.',
  },
};
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const stamp = ms => new Date(ms).toISOString().slice(0,16).replace('T',' ');

// Use the actual observation span, leaving missed probes blank even at the edges.
function timeline(rows,start,end,network,describe) {
  const scale = 600 / (end-start);
  return `<svg viewBox="0 0 600 38" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 2H600M0 19H600M0 36H600" stroke="var(--divider)" stroke-dasharray="3 4"/>
    ${rows.map(r => {
      const x = Math.max(start,r.start), y = Math.min(end,r.end);
      if (!(y>x)) return '';
      const height = network ? 4 + 30*r.value/100 : r.value ? 34 : 14;
      const warning = network ? r.value < 100 : r.value !== 0;
      const width = (y-x)*scale;
      return `<rect x="${(x-start)*scale}" y="${36-height}" width="${width-Math.min(width*.1,2)}" height="${height}"
        fill="var(--${warning ? 'accent' : 'ink'})"><title>${stamp(x)} UTC · ${describe(r.value)}</title></rect>`;
    }).join('')}</svg>`;
}

function bar(value,max,error) {
  return `<svg viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 6H240" stroke="var(--divider)" stroke-width="2"/>
    <rect y="2" width="${max ? 240*value/max : 0}" height="8" fill="var(--${error ? 'accent' : 'ink'})"/>
    <path d="M60 1v10m60-10v10m60-10v10" stroke="var(--paper)"/></svg>`;
}

export function operations(data,lang,url) {
  const section = url.searchParams.get('section'), selected = url.searchParams.get('property');
  if (!['network','infrastructure'].includes(section) || url.searchParams.get('metric')) return '';
  const network = section === 'network', t = labels[lang], common = copy[lang];
  const format = new Intl.NumberFormat(lang,{maximumFractionDigits:2}).format;
  const percent = new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:2}).format;
  const name = id => metricName(id,lang);
  const href = (property,metric) => '?' + escape(new URLSearchParams({section,property,metric,period:data.period}));
  const properties = data.properties.filter(p => p.category===section && (!selected || p.id===selected));
  const rows = data.rows.filter(r => Number.isFinite(r.value) && !Object.keys(r.dimensions).length);
  const series = (p,id) => rows.filter(r => r.property===p && r.metric===id).sort((a,b)=>a.start-b.start);
  const title = (index,label) => `<h2 class="dt-section-title"><span class="dt-index">${index}</span>${label}</h2>`;
  const metric = network ? 'network_availability' : 'provider_status';
  const traces = properties.filter(p => network ? p.id!=='network' : !p.id.startsWith('service-'));
  const describe = value => network ? percent(value/100) : common.status[value] ?? '—';
  const start = data.start || Math.min(...rows.map(r => r.start),data.end);
  let result = '';
  if (network && (!selected || selected==='network')) {
    const ready = series('network','network_ready').at(-1), nodes = series('network','network_nodes').at(-1);
    if (ready && nodes && ready.end===nodes.end) {
      result += `<a class="ops-ready" href="${href('network','network_ready')}">${name('network_ready')} · ${ready.value} / ${nodes.value} ↗</a>`;
    }
  }
  if (traces.length) {
    result += title(network ? 'NET' : 'SYS',name(metric)) + `<p>${network ? t.network : t.providers}</p>
    <div class="ops-lines">${traces.map(p => {
      const points = series(p.id,metric), last = points.at(-1);
      const uptime = data.uptime?.find(u => u.property===p.id);
      const value = network ? uptime?.percent : last?.value;
      const state = network ? uptime?.availability : last?.availability;
      return `<a href="${href(p.id,metric)}"><strong>${escape(p.name)} ↗</strong>
        <span>${Number.isFinite(value) ? describe(value) : '—'}${state && state!=='available' ? ' · '+common.availability[state] : ''}</span>
        ${points.length && data.end>start ? timeline(points,start,data.end,network,describe) : `<small>${common.availability.empty}</small>`}</a>`;
    }).join('')}</div>
    ${data.end>start ? `<div class="ops-axis"><span>${stamp(start)} UTC</span><span>${stamp(data.end)} UTC</span></div>` : ''}`;
  }
  const metrics = ['worker_invocations','worker_errors'];
  const workers = properties.filter(p=>p.id.startsWith('service-')).map(p=>({
    ...p, totals:metrics.map(id=>{
      const points = series(p.id,id);
      return points.length ? points.reduce((n,r)=>n+r.value,0) : null;
    }),
  })).sort((a,b)=>(b.totals[0] ?? -1)-(a.totals[0] ?? -1));
  if (workers.length) {
    const max = metrics.map((_,i)=>Math.max(...workers.map(p=>p.totals[i] ?? 0)));
    result += title('CF','Workers') + `<p>${t.workers}</p><div class="ops-workers">
      ${workers.map(p=>`<div><strong>${escape(p.name)}</strong>${metrics.map((id,i)=>{
        const value = p.totals[i];
        return `<a href="${href(p.id,id)}"><span>${name(id)} ↗</span><b>${value===null ? '—' : format(value)}</b>
          ${value===null ? `<small>${common.availability.empty}</small>` : bar(value,max[i],i===1)}</a>`;
      }).join('')}</div>`).join('')}</div>`;
  }
  return result ? `<section class="ops">${result}</section>` : '';
}

export const operationsCSS = `
.ops-lines a,.ops-workers>div,.ops-workers a,.ops-axis{display:grid;align-items:center;gap:.45rem 1rem;grid-template-columns:1fr auto}
.ops-lines a,.ops-workers>div{border-top:1px solid var(--divider);padding-block:1rem}
.ops-workers>div{grid-template-columns:1fr 1fr 1fr}
.ops a{text-decoration:none}
.ops a:hover :is(strong,span){text-decoration:underline;text-underline-offset:.2em}
.ops svg,.ops small{display:block;grid-column:1/-1;width:100%;height:2.5rem}
.ops-workers svg,.ops-workers small{height:1rem}
.ops span,.ops small,.ops-ready{font:500 .84rem/1.3 var(--mono)}
.ops small,.ops-axis{color:var(--soft)}
.ops-ready{display:inline-block;border-bottom:1px solid var(--accent);padding-block:.55rem}
.ops b,.ops-lines span{font:600 1rem var(--mono);text-align:right}
.ops-axis span:last-child{text-align:right}
@media(max-width:48rem){.ops-workers>div{grid-template-columns:1fr 1fr}.ops-workers strong{grid-column:1/-1}.ops-workers a{grid-template-columns:1fr;align-self:start}.ops b{text-align:left}.ops-lines a{grid-template-columns:1fr}.ops-lines span{text-align:left}.ops-axis{grid-template-columns:1fr 1fr}.ops-axis span{font-size:.72rem}}
`;
