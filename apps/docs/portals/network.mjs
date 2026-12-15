import { copy as observatoryCopy } from './observatory-labels.mjs';
import { cassette, preview } from './edition-art.mjs';
import { demos, nodes } from '../registry/pins.mjs';

const copy = {
  en: {
    downloads: 'Downloads by node',
    strap: 'Federation',
    intro: 'See which nodes can deliver each public demo tape. DotTape and Unstream use separate storage on the same Cloudflare infrastructure.',
    drawing: 'The two demo nodes and the public tape they replicate', caption: 'Public demo network',
    nodes: 'Ready nodes', tapes: 'Available tapes', replicas: 'Verified replicas',
    matrix: 'Tape availability', tape: 'Edition', base: 'Audio', illustrated: 'Illustrated',
    note: 'Open a verified copy in the catalog. Times show the last file check in UTC. A dash means no current verification.',
    operators: 'Node checks', sampled: 'Last health check', renewed: 'Authorization renewed', until: 'Authorized until',
    ready: 'Ready', unreachable: 'Unreachable', degraded: 'Degraded', unverified: 'Unverified', stale: 'Check expired', unknown: 'Unknown',
    failed: 'The registry is unavailable. Current status and counts are unknown.', retry: 'Try again',
    freshness: 'Health checks expire after 15 minutes. A file check lasts up to two hours. Both checks and the node authorization must be current.',
  },
  it: {
    downloads: 'Download per nodo',
    strap: 'Federazione',
    intro: 'Scopri quali nodi possono distribuire ogni cassetta dimostrativa pubblica. DotTape e Unstream usano archivi separati sulla stessa infrastruttura Cloudflare.',
    drawing: 'I due nodi dimostrativi e la cassetta pubblica che replicano', caption: 'Rete delle demo pubbliche',
    nodes: 'Nodi pronti', tapes: 'Cassette disponibili', replicas: 'Repliche verificate',
    matrix: 'Disponibilità delle cassette', tape: 'Edizione', base: 'Audio', illustrated: 'Illustrata',
    note: 'Apri una copia verificata nel catalogo. Gli orari indicano l’ultima verifica del file in UTC. Un trattino indica che manca una verifica valida.',
    operators: 'Verifiche dei nodi', sampled: 'Ultimo controllo del servizio', renewed: 'Rinnovo autorizzazione', until: 'Autorizzato fino al',
    ready: 'Pronto', unreachable: 'Non raggiungibile', degraded: 'Servizio limitato', unverified: 'Non verificato', stale: 'Verifica scaduta', unknown: 'Stato ignoto',
    failed: 'Il registro non è raggiungibile. Stato e conteggi non sono disponibili.', retry: 'Riprova',
    freshness: 'I controlli del servizio scadono dopo 15 minuti. La verifica del file vale fino a due ore. Servono entrambi i controlli e un’autorizzazione del nodo validi.',
  },
  fr: {
    downloads: 'Téléchargements par nœud',
    strap: 'Fédération',
    intro: 'Découvrez quels nœuds peuvent distribuer chaque cassette de démonstration publique. DotTape et Unstream utilisent des espaces de stockage distincts sur la même infrastructure Cloudflare.',
    drawing: 'Les deux nœuds de démonstration et la cassette publique qu’ils répliquent', caption: 'Réseau de démonstration public',
    nodes: 'Nœuds prêts', tapes: 'Cassettes disponibles', replicas: 'Répliques vérifiées',
    matrix: 'Disponibilité des cassettes', tape: 'Édition', base: 'Audio', illustrated: 'Illustrée',
    note: 'Ouvrez une copie vérifiée dans le catalogue. Les heures indiquent le dernier contrôle du fichier en UTC. Un tiret indique qu’aucune vérification valide n’est disponible.',
    operators: 'Contrôles des nœuds', sampled: 'Dernier contrôle du service', renewed: 'Autorisation renouvelée', until: 'Autorisé jusqu’au',
    ready: 'Prêt', unreachable: 'Injoignable', degraded: 'Service dégradé', unverified: 'Non vérifié', stale: 'Contrôle expiré', unknown: 'État inconnu',
    failed: 'Le registre est indisponible. L’état actuel et les chiffres sont inconnus.', retry: 'Réessayer',
    freshness: 'Les contrôles du service expirent après 15 minutes. La vérification du fichier reste valable deux heures au maximum. Les deux contrôles et l’autorisation du nœud doivent être valides.',
  },
  es: {
    downloads: 'Descargas por nodo',
    strap: 'Federación',
    intro: 'Descubre qué nodos pueden entregar cada casete de demostración público. DotTape y Unstream usan almacenes separados en la misma infraestructura de Cloudflare.',
    drawing: 'Los dos nodos de demostración y el casete público que replican', caption: 'Red de demostración pública',
    nodes: 'Nodos listos', tapes: 'Casetes disponibles', replicas: 'Réplicas verificadas',
    matrix: 'Disponibilidad de los casetes', tape: 'Edición', base: 'Audio', illustrated: 'Ilustrada',
    note: 'Abre una copia verificada en el catálogo. Las horas indican la última verificación del archivo en UTC. Un guion indica que no hay una verificación vigente.',
    operators: 'Controles de nodos', sampled: 'Último control del servicio', renewed: 'Renovación del permiso', until: 'Autorizado hasta',
    ready: 'Listo', unreachable: 'Inaccesible', degraded: 'Servicio limitado', unverified: 'Sin verificar', stale: 'Control caducado', unknown: 'Estado desconocido',
    failed: 'El registro no está disponible. Se desconocen el estado actual y las cifras.', retry: 'Reintentar',
    freshness: 'Los controles del servicio caducan a los 15 minutos. La verificación del archivo dura hasta dos horas. Ambos controles y la autorización del nodo deben estar vigentes.',
  },
};

const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const indicator = ready => ready ? 'var(--accent)' : 'var(--paper)';

// The two elevations share a drilled chassis. Only the signal path and indicator
// describe live state; the number of drive trays is not a replica count.
function chassis() {
  return `<defs>
    <g id="rack-bolt">
      <circle r="3.3"/><circle r="2.1" stroke-width=".55"/>
      <path d="M-1.6 1.6l3.2-3.2"/>
    </g>
    <g id="rack-vent" stroke-width=".8">
      <path d="${repeat(15, i => `M${i * 3.2} 0v9`)}"/>
    </g>
    <g id="rack-tray">
      <rect width="100" height="26" rx="1.8"/>
      <rect x="3" y="3" width="94" height="20" rx="1" stroke-width=".65"/>
      <path d="M12 3v20m64-20v20M7 8v10m2-10v10M81 8h11v10H81Z"/>
      <path d="M84 11h5m-5 3h5" stroke-width=".75"/>
      <use href="#rack-vent" x="21" y="8.5"/>
    </g>
    <g id="rack-body">
      <rect width="244" height="152" rx="3" fill="var(--paper)" stroke-width="1.4"/>
      <path d="M12 0v152M232 0v152M15 0v152M229 0v152"/>
      ${[6,238].map(x => [10,54,98,142].map(y => `<use href="#rack-bolt" x="${x}" y="${y}"/>`).join('')).join('')}
      <rect x="18" y="4" width="208" height="25" rx="2"/>
      <path d="M47 4v25M172 4v25M177 12h24v9h-24zM181 15h16m-16 3h16" stroke-width=".8"/>
      <circle cx="213" cy="16.5" r="6.5"/>
      <path d="M213 12v4m-2.6-2a3.7 3.7 0 1 0 5.2 0"/>
      ${repeat(3, row => [20,124].map(x => `<use href="#rack-tray" x="${x}" y="${34 + 29 * row}"/>`).join(''))}
      <rect x="18" y="123" width="208" height="25" rx="2"/>
      ${[25,172].map(x => `<use href="#rack-vent" x="${x}" y="131"/>`).join('')}
      ${repeat(4, i => `<g transform="translate(${79 + i * 22} 129)">
        <path d="M0 0h19v13H0zM3 3h13v6h-4v2H7V9H3z" stroke-width=".85"/>
        <path d="M6 3v2m2-2v2m2-2v2m2-2v2" stroke-width=".6"/>
      </g>`)}
    </g>
  </defs>`;
}

function blueprint(t, services, lang) {
  return `<figure class="network-schematic">
    <svg viewBox="0 0 1060 250" role="img" aria-label="${t.drawing}" fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round">
      ${chassis()}
      ${services.map((service, i) => {
        const ready = service.status === 'ready';
        return `<g transform="translate(${i ? 798 : 18} 49)">
          <use href="#rack-body"/>
          <circle cx="32.5" cy="16.5" r="6.7"/>
          <circle cx="32.5" cy="16.5" r="3.9" fill="${indicator(ready)}" stroke-width=".7"/>
          <text x="109.5" y="20.5" text-anchor="middle" stroke="none" fill="currentColor" font-family="monospace" font-size="10.5">${new URL(service.origin).hostname}</text>
        </g>
        <g transform="${i ? 'translate(1060 0) scale(-1 1)' : 'translate(0 0)'}">
          <path d="M262 99h37l19-19h32M262 151h37l19 19h32" stroke-dasharray="${ready ? 'none' : '5 5'}"/>
          ${[99,151].map(y => `<circle cx="281" cy="${y}" r="3.4" fill="${indicator(ready)}"/>`).join('')}
          <path d="M347 76l4 4-4 4m0 82l4 4-4 4"/>
        </g>`;
      }).join('')}
      <svg x="354" y="49" width="352" height="152">${cassette(demos[1], lang)}</svg>
    </svg>
    <figcaption><span>${led(services[0])} DotTape</span><span>${t.caption}</span><span>${led(services[1])} Unstream</span></figcaption>
  </figure>`;
}

const led = service => `<i class="network-led" data-state="${service.status}" aria-hidden="true"></i>`;
const timestamp = value => typeof value === 'string' ? Date.parse(value) : Number.isSafeInteger(value) ? new Date(value).getTime() : NaN;
const current = (value, now, minutes) => value <= now && now - value < minutes * 60000;

function serviceView(pin, catalog, now) {
  const match = catalog?.nodes.find(node => node.id === pin.id && node.origin === pin.origin);
  const sampled = timestamp(match?.sampledAt);
  const until = timestamp(match?.authorizedUntil);
  const renewed = timestamp(match?.renewedAt);
  let status = 'unknown';
  if (match) {
    if (match.status === 'unverified' || !(until > now)) status = 'unverified';
    else if (!current(sampled, now, 15) || match.status === 'stale') status = 'stale';
    else if (['ready', 'degraded', 'unreachable'].includes(match.status)) status = match.status;
  }
  return { ...pin, status, sampled: sampled <= now ? sampled : null, until,
    renewed: renewed <= now ? renewed : null, name: pin.id === 'dottape' ? 'DotTape' : 'Unstream' };
}

function replicaTime(pin, service, entry, now) {
  if (service.status !== 'ready' || !Array.isArray(entry?.replicas)) return null;
  const replica = entry.replicas.find(r => r.node === service.id && r.archive === pin.archive &&
    r.bytes === pin.bytes && r.codec === 'wav' && r.url === service.origin + '/tapes/' + pin.archive + '.tape' &&
    current(timestamp(r.checkedAt), now, 120));
  return replica ? timestamp(replica.checkedAt) : null;
}

// The most recent registry check is independent of historical chart filters.
export function nodeStatus(lang, catalog, now = Date.now()) {
  const t = copy[lang], directory = Array.isArray(catalog?.nodes) ? catalog : null;
  const services = nodes.map(pin => serviceView(pin,directory,now));
  const path = lang === 'en' ? '/' : '/' + lang + '/';
  return `<aside class="node-status" aria-label="${t.operators}" data-node-status data-stale="${t.stale}">
    <a href="https://network.dottape.dev${path}">${t.operators} ↗</a>
    ${services.map(service=>{
      const iso = service.sampled ? new Date(service.sampled).toISOString() : '';
      const expires = Math.min(service.sampled+900000,service.until);
      const time = iso && (iso.slice(0,10) === new Date(now).toISOString().slice(0,10) ? iso.slice(11,16) : iso.slice(0,16).replace('T',' '));
      return `<a href="?section=network&amp;property=${service.id}" data-expires="${Number.isFinite(expires) ? expires : 0}">
        <b>${service.name}</b><span>${led(service)}<span>${t[service.status]}</span></span>
        ${iso ? `<time title="${t.sampled}" datetime="${iso}">${time} UTC</time>` : ''}</a>`;
    }).join('')}</aside>`;
}

export function renderNetwork({ lang, catalog, now = Date.now() }) {
  const t = copy[lang];
  const title = { en: 'Network', it: 'Rete', fr: 'Réseau', es: 'Red' }[lang];
  const registry = 'https://registry.dottape.dev/' + (lang === 'en' ? '' : lang + '/');
  const data = Array.isArray(catalog?.nodes) && Array.isArray(catalog?.editions) ? catalog : null;
  const services = nodes.map(pin => serviceView(pin, data, now));
  const rows = demos.map(pin => {
    const entry = data?.editions.find(item => item.digest === pin.edition);
    const checks = services.map(service => replicaTime(pin, service, entry, now));
    return { pin, checks };
  });
  const counts = [
    [t.nodes, services.filter(node => node.status === 'ready').length],
    [t.tapes, rows.filter(row => row.checks.some(at => at !== null)).length],
    [t.replicas, rows.flatMap(row => row.checks).filter(at => at !== null).length],
  ];
  const dates = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC', hourCycle: 'h23' });
  const time = (ms, short = false) => {
    if (!Number.isFinite(ms)) return '—';
    const iso = new Date(ms).toISOString();
    return `<time datetime="${iso}" title="${dates.format(ms)} UTC">${short ? iso.slice(11, 16) : dates.format(ms)}</time>`;
  };
  return `<div class="network-page">
    <div class="dt-spread portal-hero">
      <div>
        <p class="dt-kicker dt-hatched">${t.strap}</p>
        <h1>${title}</h1>
        <p class="portal-lead">${t.intro}</p>
        <a class="network-history" href="https://stats.dottape.dev/${lang === 'en' ? '' : lang + '/'}?section=network">${observatoryCopy[lang].history} ↗</a><br><a class="network-history" href="https://dottape.dev/${lang === 'en' ? '' : lang + '/'}nodes/">${{en:'Register a node',it:'Registra un nodo',fr:'Enregistrer un nœud',es:'Registrar un nodo'}[lang]} ↗</a>
      </div>
      ${blueprint(t, services, lang)}
    </div>
    ${!data ? `<p class="network-error">${t.failed} <a href="?">${t.retry}</a></p>` : ''}
    <dl class="network-totals">${counts.map(([label, count]) =>
      `<div><dt>${label}</dt><dd>${data ? count : '—'}</dd></div>`).join('')}</dl>
    <section class="network-operators">
      <div class="network-heading">
        <h2 class="dt-section-title"><span class="dt-index">01</span>${t.operators}<b>UTC</b></h2>
        <p>${t.freshness}</p>
        <a class="network-downloads" href="https://stats.dottape.dev/${lang === 'en' ? '' : lang + '/'}#nodes">${t.downloads} ↗</a>
      </div>
      <div class="network-services">${services.map(service => `<article>
        <div class="network-identity"><h3>${service.name}</h3>
        <span>${led(service)}${t[service.status]}</span></div>
        <code>${new URL(service.origin).hostname}</code>
        <dl><div><dt>${t.sampled}</dt><dd>${time(service.sampled)}</dd></div>
          <div><dt>${t.renewed}</dt><dd>${time(service.renewed)}</dd></div>
          <div><dt>${t.until}</dt><dd>${time(service.until)}</dd></div></dl>
      </article>`).join('')}</div>
    </section>
    <section class="network-matrix">
      <div class="network-heading">
        <h2 class="dt-section-title"><span class="dt-index">02</span>${t.matrix}<b>UTC</b></h2>
        <p>${t.note}</p>
      </div>
      <table aria-label="${t.matrix}"><thead><tr><th scope="col">${t.tape}</th>
      ${services.map(service => `<th scope="col">${service.name}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(({ pin, checks }) => `<tr>
        <th scope="row"><div class="network-edition">${preview(pin.edition, lang)}<div>${pin.title}<small>${pin.profile === 'illustrated' ? t.illustrated : t.base} · v0.1</small></div></div></th>
        ${checks.map((at, i) => `<td>${at === null ? '—' :
          `<a href="${registry}?edition=${pin.edition}" aria-label="${pin.title} · ${pin.profile === 'illustrated' ? t.illustrated : t.base} · ${services[i].name} · ${dates.format(at)} UTC">
            ${led(services[i])}${time(at, true)}<span aria-hidden="true">↗</span></a>`}</td>`).join('')}
      </tr>`).join('')}</tbody></table>
    </section>
  </div>`;
}

export const networkCSS = `
.network-edition{display:flex;align-items:center;gap:1rem}
@media(max-width:720px){.network-edition{flex-direction:column;align-items:flex-start;gap:.45rem}}
.network-page h1{margin-bottom:1rem}
.network-heading p,.network-error{line-height:1.55;max-width:70ch;color:var(--soft);margin:.65rem 0 1.6rem}
.network-page .portal-hero{grid-template-columns:minmax(0,34fr) minmax(0,63fr)}
.network-page .portal-lead{font-size:clamp(1.02rem,1.42vw,1.2rem)}
.network-page .network-error{border-left:3px solid var(--accent);padding-left:1rem;color:var(--ink)}
.network-schematic{border:var(--plate-rule);min-width:0}
.network-schematic>svg{display:block;width:100%;height:auto;color:var(--ink);margin:3.5% 0}
.network-schematic figcaption,.network-totals{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));text-align:center}
.network-schematic figcaption{grid-template-columns:26.4% 1fr 26.4%}
.network-schematic figcaption{font:500 clamp(.65rem,1vw,.8rem)/1.4 var(--mono);letter-spacing:.02em;border-top:var(--plate-rule)}
.network-schematic figcaption span,.network-identity span,.network-matrix a{display:inline-flex;align-items:center;justify-content:center;gap:.55rem}
.network-schematic figcaption span{padding:.68rem .2rem}
.network-schematic figcaption span:nth-child(2){color:var(--soft);border-inline:var(--plate-rule)}
.network-led{display:inline-block;background:var(--paper);width:.64rem;height:.64rem;border:1px solid var(--ink);border-radius:50%;flex:none}
.network-led[data-state="ready"]{background:var(--accent);border-color:var(--accent)}
.node-status{display:flex;flex-wrap:wrap;gap:.65rem 2rem;align-items:center;border-block:1px solid var(--ink);padding:.9rem 0;margin:0 0 1.5rem;font:500 .84rem/1.45 var(--mono)}
.node-status a{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;text-decoration:none}
.node-status a:first-child{margin-inline-end:auto;text-transform:uppercase;font-weight:600}
.node-status a:hover{text-decoration:underline}
.node-status a>span{display:flex;gap:.42rem;align-items:center}
.node-status time{color:var(--soft);font-size:.8rem}
.network-led[data-state="unreachable"]{border:2px solid var(--accent);border-radius:0;transform:rotate(45deg)}
@media(max-width:54rem){.node-status{display:grid;grid-template-columns:1fr;gap:.4rem}.node-status a{min-height:1.75rem}.node-status time{margin-left:auto}.node-status b{min-width:5rem}}
.network-led[data-state="degraded"]{background:var(--ink)}
.network-totals{margin:0;border-block:var(--plate-rule);padding:1.4rem 0}
.network-totals div{display:flex;flex-direction:column-reverse;justify-content:flex-end;align-items:center;gap:.55rem;padding:0 .35rem}
.network-totals div+div{border-left:1px solid var(--divider)}
.network-totals dd{margin:0;font:700 clamp(2.4rem,5vw,4.2rem)/1 var(--mono);letter-spacing:-.06em}
.network-totals dt{font:500 clamp(.69rem,1.25vw,.87rem)/1.35 var(--mono);color:var(--soft);overflow-wrap:anywhere}
.network-page section{display:grid;grid-template-columns:minmax(0,27fr) minmax(0,70fr);gap:var(--column-gap);margin-top:var(--block-space);align-items:start}
.network-heading p{font-size:1rem;margin-top:1.1rem;text-wrap:pretty}
.network-history{display:inline-block;margin-top:1rem}
.network-downloads{display:inline-block;font:500 .9rem/1.45 var(--mono);margin-bottom:1.5rem}
.network-heading h2{overflow-wrap:anywhere}
.network-matrix table{border-collapse:collapse;width:100%;table-layout:fixed;border-top:1px solid var(--ink)}
.network-matrix tr{border-bottom:1px solid var(--divider)}
.network-matrix :is(td,th){padding:1.15rem .25rem;text-align:center;overflow-wrap:anywhere}
.network-matrix th:first-child{width:45%;text-align:left;padding-left:0}
.network-matrix thead th,.network-matrix small,.network-matrix td{font:500 .9rem var(--mono)}
.network-matrix tbody th{font-size:clamp(1rem,2vw,1.4rem);letter-spacing:-.025em}
.network-matrix small{display:block;color:var(--soft);font-size:.77rem;letter-spacing:0;margin-top:.38rem}
.network-matrix a{color:inherit;min-height:44px;text-decoration:none}
.network-matrix a:hover time{text-decoration:underline}
.network-services{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(1.5rem,3vw,3rem)}
.network-services article{border-top:1px solid var(--ink);padding-top:1.35rem}
.network-identity,.network-services dl div{display:flex;align-items:baseline;gap:.6rem;flex-wrap:wrap;justify-content:space-between}
.network-identity h3{margin:0;font-size:1.55rem;letter-spacing:-.045em}
.network-identity span,.network-services :is(code,dd){font:500 .83rem var(--mono)}
.network-services code{display:block;margin-top:.35rem;color:var(--soft);overflow-wrap:anywhere}
.network-services dl{margin:1.5rem 0 0}
.network-services dl div{border-top:1px solid var(--divider);padding:.85rem 0}
.network-services dt{font-size:.92rem;color:var(--soft)}
.network-services dd{margin:0}
@media(max-width:66rem){
 .network-page section{grid-template-columns:1fr;gap:0}
 .network-heading p{max-width:75ch}
 .network-page .portal-hero{grid-template-columns:minmax(0,36fr) minmax(0,60fr)}
}
@media(max-width:53rem){
 .network-page .portal-hero{grid-template-columns:minmax(0,1fr)}
 .network-page .portal-lead{max-width:60ch}
}
@media(max-width:50rem){
 .network-services{grid-template-columns:1fr}
 .network-matrix thead th,.network-matrix td{font-size:clamp(.72rem,2.7vw,.85rem)}
 .network-matrix th:first-child{width:40%}
 .network-matrix :is(td,th){padding:.8rem .1rem}
 .network-matrix a,.network-schematic figcaption span{gap:.3rem}
 .network-schematic figcaption{letter-spacing:0}
 .network-schematic>svg{margin:.65rem 0}
 .network-schematic>svg>g{stroke-width:1.55}
}
@media(max-width:30rem){
 .network-schematic figcaption{grid-template-columns:1fr 1fr}
 .network-schematic figcaption span:nth-child(2){grid-column:1/-1;grid-row:2;border-inline:0;border-top:1px solid var(--rule)}
 .network-schematic figcaption span:last-child{border-left:var(--plate-rule)}
 .network-matrix a span{display:none}
}
`;
