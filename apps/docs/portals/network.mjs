import { demos, nodes } from '../registry/pins.mjs';

const copy = {
  en: {
    intro: 'See which nodes can deliver each public demo tape. DotTape and Unstream use separate storage on the same Cloudflare infrastructure.',
    drawing: 'The two demo nodes and the public tape they replicate', caption: 'Public demo network',
    nodes: 'Ready nodes', tapes: 'Available tapes', replicas: 'Verified replicas',
    matrix: 'Tape availability', tape: 'Edition', base: 'Audio', illustrated: 'Illustrated',
    note: 'Open a verified copy in the catalog. Times show the last file check in UTC. A dash means no current verification.',
    operators: 'Node checks', sampled: 'Last health check', renewed: 'Authorization renewed', until: 'Authorized until',
    ready: 'Ready', degraded: 'Degraded', unverified: 'Unverified', stale: 'Check expired', unknown: 'Unknown',
    failed: 'The registry is unavailable. Current status and counts are unknown.', retry: 'Try again',
    freshness: 'Health checks expire after 15 minutes. A file check lasts up to two hours. Both checks and the node authorization must be current.',
  },
  it: {
    intro: 'Scopri quali nodi possono distribuire ogni cassetta dimostrativa pubblica. DotTape e Unstream usano archivi separati sulla stessa infrastruttura Cloudflare.',
    drawing: 'I due nodi dimostrativi e la cassetta pubblica che replicano', caption: 'Rete delle demo pubbliche',
    nodes: 'Nodi pronti', tapes: 'Cassette disponibili', replicas: 'Repliche verificate',
    matrix: 'Disponibilità delle cassette', tape: 'Edizione', base: 'Audio', illustrated: 'Illustrata',
    note: 'Apri una copia verificata nel catalogo. Gli orari indicano l’ultima verifica del file in UTC. Un trattino indica che manca una verifica valida.',
    operators: 'Verifiche dei nodi', sampled: 'Ultimo controllo del servizio', renewed: 'Rinnovo autorizzazione', until: 'Autorizzato fino al',
    ready: 'Pronto', degraded: 'Servizio limitato', unverified: 'Non verificato', stale: 'Verifica scaduta', unknown: 'Stato ignoto',
    failed: 'Il registro non è raggiungibile. Stato e conteggi non sono disponibili.', retry: 'Riprova',
    freshness: 'I controlli del servizio scadono dopo 15 minuti. La verifica del file vale fino a due ore. Servono entrambi i controlli e un’autorizzazione del nodo validi.',
  },
  fr: {
    intro: 'Découvrez quels nœuds peuvent distribuer chaque cassette de démonstration publique. DotTape et Unstream utilisent des espaces de stockage distincts sur la même infrastructure Cloudflare.',
    drawing: 'Les deux nœuds de démonstration et la cassette publique qu’ils répliquent', caption: 'Réseau de démonstration public',
    nodes: 'Nœuds prêts', tapes: 'Cassettes disponibles', replicas: 'Répliques vérifiées',
    matrix: 'Disponibilité des cassettes', tape: 'Édition', base: 'Audio', illustrated: 'Illustrée',
    note: 'Ouvrez une copie vérifiée dans le catalogue. Les heures indiquent le dernier contrôle du fichier en UTC. Un tiret indique qu’aucune vérification valide n’est disponible.',
    operators: 'Contrôles des nœuds', sampled: 'Dernier contrôle du service', renewed: 'Autorisation renouvelée', until: 'Autorisé jusqu’au',
    ready: 'Prêt', degraded: 'Service dégradé', unverified: 'Non vérifié', stale: 'Contrôle expiré', unknown: 'État inconnu',
    failed: 'Le registre est indisponible. L’état actuel et les chiffres sont inconnus.', retry: 'Réessayer',
    freshness: 'Les contrôles du service expirent après 15 minutes. La vérification du fichier reste valable deux heures au maximum. Les deux contrôles et l’autorisation du nœud doivent être valides.',
  },
  es: {
    intro: 'Descubre qué nodos pueden entregar cada casete de demostración público. DotTape y Unstream usan almacenes separados en la misma infraestructura de Cloudflare.',
    drawing: 'Los dos nodos de demostración y el casete público que replican', caption: 'Red de demostración pública',
    nodes: 'Nodos listos', tapes: 'Casetes disponibles', replicas: 'Réplicas verificadas',
    matrix: 'Disponibilidad de los casetes', tape: 'Edición', base: 'Audio', illustrated: 'Ilustrada',
    note: 'Abre una copia verificada en el catálogo. Las horas indican la última verificación del archivo en UTC. Un guion indica que no hay una verificación vigente.',
    operators: 'Controles de nodos', sampled: 'Último control del servicio', renewed: 'Renovación del permiso', until: 'Autorizado hasta',
    ready: 'Listo', degraded: 'Servicio limitado', unverified: 'Sin verificar', stale: 'Control caducado', unknown: 'Estado desconocido',
    failed: 'El registro no está disponible. Se desconocen el estado actual y las cifras.', retry: 'Reintentar',
    freshness: 'Los controles del servicio caducan a los 15 minutos. La verificación del archivo dura hasta dos horas. Ambos controles y la autorización del nodo deben estar vigentes.',
  },
};

const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const indicator = ready => ready ? 'var(--accent)' : 'var(--paper)';

function rack(x, ready) {
  return `<g transform="translate(${x} 94)" fill="var(--paper)">
    <path d="M0 0L42 -34H215L173 0Z" fill="var(--subtle)"/>
    ${repeat(10, i => `<path d="M${57 + 6 * i} -25l-19 15"/>`)}
    <path d="M173 0L215 -34V86L173 120Z"/>
    ${repeat(3, i => `<g transform="translate(0 ${i * 40})">
      <path d="M173 40l42 -34"/>
      <rect width="173" height="40" rx="3"/>
      <rect x="7" y="7" width="159" height="26" rx="2"/>
      <circle cx="21" cy="20" r="5" fill="${indicator(ready)}"/>
      <circle cx="36" cy="20" r="2" fill="currentColor"/>
      ${repeat(11, j => `<path d="M${56 + 5 * j} 13v14" stroke-width="2.5"/>`)}
      <path d="M123 16h31v8h-31zM130 20h17"/>
      ${repeat(5, j => `<path d="M${185 + j * 4} ${13 - j * 3.2}v12"/>`)}
    </g>`)}
    <path d="M11 120v6h23v-6m108 0v6h23v-6" fill="currentColor"/>
  </g>`;
}

function reel(x) {
  return `<g transform="translate(${x} 91)">
    <circle r="26" fill="var(--paper)"/><circle r="21" stroke-width="1"/>
    ${repeat(6, i => `<path transform="rotate(${i * 60})" d="M-3 -21v7h6v-7" fill="currentColor"/>`)}
    <circle r="10" stroke-dasharray="2 3" stroke-width="1"/>
    <path d="M-5 0h10M0 -5v10" stroke-width="1"/>
  </g>`;
}

function blueprint(t, services) {
  const [left, right] = services.map(node => node.status === 'ready');
  return `<figure class="network-schematic">
    <svg viewBox="0 0 1060 272" role="img" aria-label="${t.drawing}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round">
      <defs><pattern id="network-dots" width="13" height="13" patternUnits="userSpaceOnUse">
        <circle cx="6" cy="6" r="1" stroke="none" fill="var(--divider)"/>
      </pattern></defs>
      <rect width="1060" height="272" fill="url(#network-dots)" stroke="none"/>
      <g stroke-width="1.3">${[20,1040].map(x => [20,252].map(y =>
        `<path d="M${x - 9} ${y}h18m-9 -9v18"/>`).join('')).join('')}</g>
      <path d="M530 0v272M0 136h1060" stroke-dasharray="7 7" stroke-width="1" stroke="var(--soft)"/>
      ${[left, right].map((ok,i) => `<g transform="${i ? 'translate(1060 0) scale(-1 1)' : 'translate(0 0)'}">
        <path d="M238 119h64l30 -30h80m-174 64h64l30 30h80" stroke-dasharray="${ok ? 'none' : '5 6'}"/>
        <circle cx="302" cy="119" r="5" fill="${indicator(ok)}"/>
        <circle cx="332" cy="183" r="5" fill="${indicator(ok)}"/>
      </g>`).join('')}
      ${rack(45, left)}${rack(800, right)}
      <g transform="translate(386 46)" fill="var(--paper)">
        <rect width="288" height="180" rx="10" stroke-width="3"/>
        <rect x="13" y="12" width="262" height="121" rx="8" fill="var(--subtle)"/>
        <rect x="24" y="22" width="240" height="26" rx="3"/>
        <path d="M35 41l6 -13 6 13m-10 -4h8M56 39h195" fill="none"/>
        <path d="M13 78h262v23H13z" fill="var(--accent)" stroke="none"/>
        <rect x="41" y="57" width="206" height="68" rx="34" fill="var(--ink)"/>
        <rect x="112" y="76" width="64" height="30" rx="4"/>
        ${repeat(9, i => `<path d="M${120 + i * 6} 86v${i % 4 === 0 ? 11 : 6}" stroke-width="1.4"/>`)}
        ${reel(76)}${reel(212)}
        <path d="M38 180l12 -37h188l12 37z" fill="var(--subtle)"/>
        <circle cx="70" cy="165" r="7"/><circle cx="218" cy="165" r="7"/>
        <path d="M100 160h12v10h-12zM176 160h12v10h-12z"/>
        ${[[8,8],[280,8],[8,172],[280,172],[144,152]].map(([x,y]) =>
          `<circle cx="${x}" cy="${y}" r="3.5"/><path d="M${x-2} ${y+2}l4 -4" stroke-width="1"/>`).join('')}
      </g>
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
    else if (['ready', 'degraded'].includes(match.status)) status = match.status;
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
    <h1>${title}</h1>
    <p class="network-intro">${t.intro}</p>
    ${!data ? `<p class="network-error">${t.failed} <a href="?">${t.retry}</a></p>` : ''}
    ${blueprint(t, services)}
    <dl class="network-totals">${counts.map(([label, count]) =>
      `<div><dt>${label}</dt><dd>${data ? count : '—'}</dd></div>`).join('')}</dl>
    <section class="network-matrix">
      <h2>${t.matrix}</h2><p>${t.note}</p>
      <table aria-label="${t.matrix}"><thead><tr><th scope="col">${t.tape}</th>
      ${services.map(service => `<th scope="col">${service.name}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(({ pin, checks }) => `<tr>
        <th scope="row">${pin.title}<small>${pin.profile === 'illustrated' ? t.illustrated : t.base} · v0.1</small></th>
        ${checks.map((at, i) => `<td>${at === null ? '—' :
          `<a href="${registry}?edition=${pin.edition}" aria-label="${pin.title} · ${pin.profile === 'illustrated' ? t.illustrated : t.base} · ${services[i].name} · ${dates.format(at)} UTC">
            ${led(services[i])}${time(at, true)}<span aria-hidden="true">↗</span></a>`}</td>`).join('')}
      </tr>`).join('')}</tbody></table>
    </section>
    <section class="network-operators">
      <h2>${t.operators} · UTC</h2><p>${t.freshness}</p>
      <div class="network-services">${services.map(service => `<article>
        <div class="network-identity"><h3>${service.name}</h3>
        <span>${led(service)}${t[service.status]}</span></div>
        <code>${new URL(service.origin).hostname}</code>
        <dl><div><dt>${t.sampled}</dt><dd>${time(service.sampled)}</dd></div>
          <div><dt>${t.renewed}</dt><dd>${time(service.renewed)}</dd></div>
          <div><dt>${t.until}</dt><dd>${time(service.until)}</dd></div></dl>
      </article>`).join('')}</div>
    </section>
  </div>`;
}

export const networkCSS = `
.network-page h1{margin-bottom:1rem}
.network-page p{line-height:1.55;max-width:70ch;color:var(--soft);margin:.65rem 0 1.6rem}
.network-page .network-intro{font-size:clamp(1rem,1.8vw,1.32rem);letter-spacing:-.02em;max-width:64ch}
.network-page .network-error{border-left:3px solid var(--accent);padding-left:1rem;color:var(--ink)}
.network-schematic{margin:2rem 0 0;border-block:1px solid var(--ink)}
.network-schematic svg{display:block;width:100%;height:auto;color:var(--ink)}
.network-schematic figcaption,.network-totals{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));text-align:center}
.network-schematic figcaption{font:500 clamp(.68rem,1.15vw,.85rem) var(--mono);letter-spacing:.04em;align-items:center;padding:.7rem 0 1.15rem}
.network-schematic figcaption span,.network-identity span,.network-matrix a{display:inline-flex;align-items:center;justify-content:center;gap:.55rem}
.network-schematic figcaption span:nth-child(2){color:var(--soft)}
.network-led{display:inline-block;background:var(--paper);width:.64rem;height:.64rem;border:1px solid var(--ink);border-radius:50%;flex:none}
.network-led[data-state="ready"]{background:var(--accent);border-color:var(--accent)}
.network-led[data-state="degraded"]{background:var(--ink)}
.network-totals{margin:0;border-bottom:1px solid var(--ink);padding:1.4rem 0}
.network-totals div{display:flex;flex-direction:column-reverse;justify-content:flex-end;align-items:center;gap:.55rem;padding:0 .35rem}
.network-totals div+div{border-left:1px solid var(--divider)}
.network-totals dd{margin:0;font-size:clamp(2.4rem,5vw,4.2rem);font-weight:700;line-height:1;letter-spacing:-.06em}
.network-totals dt{font:500 clamp(.69rem,1.25vw,.87rem)/1.35 var(--mono);color:var(--soft);overflow-wrap:anywhere}
.network-page section{margin-top:clamp(2.6rem,6vw,5rem)}
.network-page h2{margin:0;line-height:1.13;font-size:clamp(1.7rem,3.8vw,2.7rem);letter-spacing:-.055em;overflow-wrap:anywhere}
.network-matrix table{border-collapse:collapse;width:100%;table-layout:fixed;border-top:1px solid var(--ink)}
.network-matrix tr{border-bottom:1px solid var(--divider)}
.network-matrix :is(td,th){padding:1.15rem .25rem;text-align:center;overflow-wrap:anywhere}
.network-matrix th:first-child{width:45%;text-align:left;padding-left:0}
.network-matrix thead th,.network-matrix small,.network-matrix td{font:500 .9rem var(--mono)}
.network-matrix tbody th{font-size:clamp(1rem,2vw,1.4rem);letter-spacing:-.025em}
.network-matrix small{display:block;color:var(--soft);font-size:.77rem;letter-spacing:0;margin-top:.38rem}
.network-matrix a{color:inherit;min-height:44px;text-decoration:none}
.network-matrix a:hover time{text-decoration:underline}
.network-services{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(2rem,5vw,5rem)}
.network-services article{border-top:1px solid var(--ink);padding-top:1.35rem}
.network-identity,.network-services dl div{display:flex;align-items:baseline;gap:.6rem;flex-wrap:wrap;justify-content:space-between}
.network-identity h3{margin:0;font-size:1.55rem;letter-spacing:-.045em}
.network-identity span,.network-services :is(code,dd){font:500 .83rem var(--mono)}
.network-services code{display:block;margin-top:.35rem;color:var(--soft);overflow-wrap:anywhere}
.network-services dl{margin:1.5rem 0 0}
.network-services dl div{border-top:1px solid var(--divider);padding:.85rem 0}
.network-services dt{font-size:.92rem;color:var(--soft)}
.network-services dd{margin:0}
@media(max-width:50rem){
 .network-services{grid-template-columns:1fr}
 .network-matrix thead th,.network-matrix td{font-size:clamp(.72rem,2.7vw,.85rem)}
 .network-matrix th:first-child{width:40%}
 .network-matrix :is(td,th){padding:.8rem .1rem}
 .network-matrix a,.network-schematic figcaption span{gap:.3rem}
 .network-schematic figcaption{letter-spacing:0}
 .network-schematic svg{margin:.65rem 0}
 .network-schematic svg g{stroke-width:3}
 .network-schematic svg path,.network-schematic svg rect,.network-schematic svg circle{vector-effect:non-scaling-stroke;stroke-width:1}
}
@media(max-width:30rem){
 .network-schematic figcaption{grid-template-columns:1fr 1fr}
 .network-schematic figcaption span:nth-child(2){grid-column:1/-1;grid-row:2;margin-top:.7rem}
 .network-matrix a span{display:none}
}
`;
