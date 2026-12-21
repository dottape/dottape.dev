import { nodes } from '../../docs/registry/pins.mjs';

export const minute = 60000, hour = 60 * minute, day = 24 * hour;
export const dailySources = ['events','github-traffic','referrals','cloudflare-zone','accounts','catalog','browser'];
export const intervals = {
  events:86400, accounts:86400, catalog:86400, browser:86400,
  'cloudflare-zone': 21600, referrals: 3600, network: 300, 'provider-status': 300, 'cloudflare-http': 900, 'cloudflare-workers': 900,
  github: 21600, 'github-traffic': 21600, music: 60,
};
const labels = {
  events:'Workers Analytics Engine', accounts:'.tape Accounts', catalog:'DotTape Catalog', browser:'Cloudflare Web Analytics',
  'cloudflare-zone':'Cloudflare Zone', referrals:'DotTape HTML', network: 'DotTape Registry', 'provider-status': 'Statuspage', 'cloudflare-http': 'Cloudflare HTTP',
  'cloudflare-workers': 'Cloudflare Workers', github: 'GitHub', 'github-traffic': 'GitHub Traffic', music: 'Open Analytics Live',
};
export const sources = Object.entries(intervals).map(([id, interval]) => ({ id, interval, name: labels[id] }));

// Private bindings and script names never enter the public catalogue.
const sites = [
  ['docs', 'dottape.dev', 'dottape-docs'],
  ['studio', 'studio.dottape.dev', 'dottape-studio'],
  ['stats', 'stats.dottape.dev'], ['registry', 'registry.dottape.dev'], ['network-site', 'network.dottape.dev'],
  ['community-site', 'community.dottape.dev', 'dottape-openheard'],
  ['player', 'unstream.app', 'unstream-web'],
  ['tapes', 'tapes.dottape.dev', 'dottape-demo-node'], ['distribution', 'tapes.unstream.app', 'unstream-demo-node'],
];
export const kitIds = ['tapekit-swift','tapekit-kotlin','tapekit-qt','tapekit-js','account-kit'];
export const properties = [
  { id:'opt-in', name:'Unstream · Studio · Playground', category:'ecosystem', sources:['events'] },
  { id:'accounts', name:'.tape Accounts', category:'ecosystem', sources:['accounts'] },
  { id:'catalog', name:'DotTape Catalog', category:'ecosystem', sources:['catalog'] },
  { id: 'music', name: 'DotTape', category: 'music', sources: ['music'] },
  { id: 'network', name: 'DotTape Network', category: 'network', sources: ['network'] },
  ...nodes.map(node => ({ id: node.id, name: new URL(node.origin).hostname, category: 'network', sources: ['network'] })),
  ...['dottape.dev','unstream.app'].map((zone,i) => ({
    id: i ? 'zone-unstream' : 'zone-dottape', name: zone + ' (+ *.' + zone + ')', category:'web',
    sources:['cloudflare-zone'], zoneKey:i ? 'OBS_ZONE_UNSTREAM' : 'OBS_ZONE_DOTTAPE',
  })),
  ...sites.map(([id,host]) => ({ id, host, name: host, category: 'web',
    sources:['cloudflare-http', ...(id==='docs' ? ['referrals'] : []),
      ...(['tapes','distribution'].includes(id) ? [] : ['browser'])],
    ...(id==='community-site' && {omitPaths:true}),
    ...(id==='player' && {embedPath:'/embed/v1/'}),
    zoneKey: host.endsWith('unstream.app') ? 'OBS_ZONE_UNSTREAM' : 'OBS_ZONE_DOTTAPE' })),
  ...[...sites.filter(item => item[2]), ['portals','DotTape Portals','dottape-portals']].map(([id,name,worker]) =>
    ({ id: 'service-' + id, name, worker, category: 'infrastructure', sources: ['cloudflare-workers'] })),
  ...['dottape/dottape.dev','dottape/node-cloudflare','dottape/.github'].map((repo,i) =>
    ({ id: ['standard','node-template','organization'][i], name: repo, repo, discussions:repo==='dottape/dottape.dev', category: 'github', sources: ['github','github-traffic'] })),
  ...kitIds.map(id => ({
    id, name:'dottape/'+id, repo:'dottape/'+id, category:'github', sources:['github','github-traffic'],
  })),
  ...['GitHub','Cloudflare'].map(name => ({ id: name.toLowerCase(), name, category: 'infrastructure', sources: ['provider-status'] })),
];
export const byProperty = new Map(properties.map(p => [p.id, p]));
// Public references are reviewed separately from runtime measurements.
// No compatibility certification or installation count is implied.
export const implementations = [
  {name:'DotTape Playground',kind:'validator',platforms:['web'],status:'experimental',url:'https://dottape.dev/playground/'},
  {name:'DotTape Studio',kind:'builder',platforms:['web'],status:'experimental',url:'https://studio.dottape.dev/'},
  {name:'Unstream Web',kind:'player',platforms:['web'],status:'self-reported',url:'https://unstream.app/'},
  {name:'DotTape Node',kind:'distribution',platforms:['cloudflare-workers'],status:'experimental',url:'https://github.com/dottape/node-cloudflare'},
];
export const publicProperties = properties.map(({id,name,category}) => ({ id,name,category }));
