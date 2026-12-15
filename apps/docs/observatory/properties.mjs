import { nodes } from '../registry/pins.mjs';

export const minute = 60000, hour = 60 * minute, day = 24 * hour;
export const intervals = {
  network: 300, 'provider-status': 300, 'cloudflare-http': 900, 'cloudflare-workers': 900,
  github: 21600, 'github-traffic': 21600, music: 60,
};
const labels = {
  network: 'DotTape Registry', 'provider-status': 'Statuspage', 'cloudflare-http': 'Cloudflare HTTP',
  'cloudflare-workers': 'Cloudflare Workers', github: 'GitHub', 'github-traffic': 'GitHub Traffic', music: 'Open Analytics Live',
};
export const sources = Object.entries(intervals).map(([id, interval]) => ({ id, interval, name: labels[id] }));

// Private bindings and script names never enter the public catalogue.
const sites = [
  ['docs', 'dottape.dev', 'dottape-docs'],
  ['studio', 'studio.dottape.dev', 'dottape-studio'],
  ['stats', 'stats.dottape.dev'], ['registry', 'registry.dottape.dev'], ['network-site', 'network.dottape.dev'],
  ['player', 'unstream.app', 'unstream-web'],
  ['tapes', 'tapes.dottape.dev', 'dottape-demo-node'], ['distribution', 'tapes.unstream.app', 'unstream-demo-node'],
];
export const properties = [
  { id: 'music', name: 'DotTape', category: 'music', sources: ['music'] },
  { id: 'network', name: 'DotTape Network', category: 'network', sources: ['network'] },
  ...nodes.map(node => ({ id: node.id, name: new URL(node.origin).hostname, category: 'network', sources: ['network'] })),
  ...sites.map(([id,host]) => ({ id, host, name: host, category: 'web', sources: ['cloudflare-http'],
    zoneKey: host.endsWith('unstream.app') ? 'OBS_ZONE_UNSTREAM' : 'OBS_ZONE_DOTTAPE' })),
  ...[...sites.filter(item => item[2]), ['portals','DotTape Portals','dottape-portals']].map(([id,name,worker]) =>
    ({ id: 'service-' + id, name, worker, category: 'infrastructure', sources: ['cloudflare-workers'] })),
  ...['dottape/dottape.dev','dottape/node-cloudflare','dottape/.github'].map((repo,i) =>
    ({ id: ['standard','node-template','organization'][i], name: repo, repo, discussions:repo==='dottape/dottape.dev', category: 'github', sources: ['github','github-traffic'] })),
  ...['GitHub','Cloudflare'].map(name => ({ id: name.toLowerCase(), name, category: 'infrastructure', sources: ['provider-status'] })),
];
export const byProperty = new Map(properties.map(p => [p.id, p]));
export const publicProperties = properties.map(({id,name,category}) => ({ id,name,category }));
