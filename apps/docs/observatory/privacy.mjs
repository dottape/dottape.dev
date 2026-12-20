import { properties } from './properties.mjs';

const publicDomains = new Set([...properties.map(p => p.host).filter(Boolean),
  'producthunt.com','chatgpt.com','perplexity.ai','claude.ai','github.com','google.com','google.it','google.fr','google.es','bing.com','duckduckgo.com',
  'reddit.com','news.ycombinator.com','linkedin.com','x.com','t.co','instagram.com','facebook.com','bsky.app','youtube.com']);
export const publicReferrers = Object.freeze([...publicDomains]);
const paths = new Set(['/', '/issues','/pull','/pulls','/releases','/blob','/tree','/discussions','/wiki','/actions',
  '/commits','/other','/spec','/open-analytics','/community','/network','/playground','/rfc','/rfcs','/privacy','/roadmap','/open-finance']);
// Only public, canonical documents. Never treat arbitrary slugs as page labels.
const pages = new Set(['/', '/artists/', '/brands/', '/community/', '/contributors/', '/curators/',
  '/decisions/', '/domain-model/', '/examples/', '/glossary/', '/governance/', '/listen/', '/listeners/',
  '/manifesto/', '/open-analytics/', '/open-finance/', '/open-questions/', '/playground/', '/principles/',
  '/privacy/', '/rfc/', '/roadmap/', '/spec/', '/spec/v0.1/', '/spec/v0.2/', '/embed/v1/',
  ...Array.from({length:17}, (_,i) => '/rfc/'+String(i+1).padStart(4,'0')+'/')]);
const codes = {
  device:['desktop','mobile','tablet','other'],
  browser:['chrome','safari','firefox','edge','opera','other'],
  os:['android','ios','macos','windows','linux','other'],
  category: ['ai-crawler','ai-search','ai-assistant','search','monitoring','other-verified'],
  status: ['1xx','2xx','3xx','4xx','5xx'], bot: ['verified','unclassified'], cache: ['hit','other'],
  outcome: ['ok','exception','exceededCpu','exceededMemory','canceled','other'],
  component: ['workers','workers-assets','workers-kv','d1','r2','pages','analytics','web-analytics','dns','cdn','git','api','issues','pull-requests','actions'],
};

// Classification describes the published referrer alone. Missing headers
// cannot establish direct acquisition or cross-product attribution.
export function channel(domain) {
  if (!publicDomains.has(domain)) return 'unknown';
  if (domain==='producthunt.com') return 'product-hunt';
  if (domain==='github.com') return 'github';
  if (domain==='community.dottape.dev') return 'community';
  if (['chatgpt.com','perplexity.ai','claude.ai'].includes(domain)) return 'ai-assistants';
  if (domain.startsWith('google.') || ['bing.com','duckduckgo.com'].includes(domain)) return 'organic-search';
  if (['reddit.com','news.ycombinator.com','linkedin.com','x.com','t.co','instagram.com','facebook.com','bsky.app','youtube.com'].includes(domain)) return 'social';
  return 'external-websites';
}

export function label(key, input) {
  if (typeof input !== 'string' || input.length > 512) return null;
  if (key === 'page') return pages.has(input.replace(/^\/(it|fr|es)(?=\/)/,'')) ? input : null;
  if (key === 'country') return /^[A-Z]{2}$/.test(input) ? input : null;
  if (key === 'referrer') {
    try {
      const url = new URL(input.includes('://') ? input : 'https://' + input);
      const host = url.hostname.replace(/^www\./,'');
      return /^https?:$/.test(url.protocol) && publicDomains.has(host) ? host : null;
    } catch { return null; }
  }
  if (key === 'route' && /^\/(?!\/)/.test(input)) {
    const path = input.split(/[?#]/)[0].replace(/^\/(it|fr|es)(?=\/|$)/, '').replace(/\/$/, '') || '/';
    const section = '/' + path.split('/')[1];
    return paths.has(section) ? section : null;
  }
  return Object.hasOwn(codes, key) && codes[key].includes(input) ? input : null;
}

// Do not release a residual by subtracting published categories from a total.
// Each breakdown is independent. Suppress the whole family on any small cell.
export function sanitize(observations, source, definitions, threshold = 10) {
  const minimum = Math.max(10, Number.isSafeInteger(threshold) ? threshold : 10);
  const hidden = new Set(), seen = new Set(), accepted = [];
  if (!Array.isArray(observations) || observations.length > 3000) throw new Error('Invalid batch');
  for (const {metric, start, end, value, dimensions = {}, completeness = 1, quality, weight} of observations) {
    const def = definitions[metric];
    if (!Object.hasOwn(definitions,metric) || def.source !== source || !Number.isFinite(value) || value < 0 ||
        !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end <= start ||
        !Number.isFinite(completeness) || completeness < 0 || completeness > 1 ||
        (quality !== undefined && !['exact','sampled','estimated','observed','derived'].includes(quality))) throw new Error('Invalid observation');
    const keys = Object.keys(dimensions);
    if (keys.length > 1) throw new Error('Joint dimension forbidden');
    const key = keys[0], safe = key ? label(key,dimensions[key]) : null;
    // No total or residual is reported for the standalone page ranking.
    if (key === 'page' && metric === 'http_top_pages' && (!safe || value < minimum)) continue;
    const family = [metric,start,key].join(':');
    if (keys.length && (!safe || (['country','referrer','page','route','category','device','browser','os'].includes(key) && value < minimum))) {
      hidden.add(family);
      continue;
    }
    const identity = family + ':' + safe;
    if (seen.has(identity)) { hidden.add(family); continue; }
    seen.add(identity);
    const row = {metric,start,end,value,dimensions: key ? {[key]: safe} : {},quality: quality ?? def.quality,completeness};
    if (def.aggregation === 'weighted') {
      if (!Number.isFinite(weight) || weight <= 0 || value > 100) throw new Error('Invalid ratio');
      row.weight = weight;
    }
    accepted.push({family,row});
  }
  return accepted.filter(x => !hidden.has(x.family)).map(x => x.row);
}

export function publicIncident(property, item) {
  const {id,title,start,end,status,updated,kind} = item;
  if (!['github','cloudflare'].includes(property) || !/^[a-z0-9-]{1,48}$/i.test(id) ||
      !['incident','maintenance'].includes(kind) || !/^[a-z_]{1,32}$/.test(status) ||
      !Number.isSafeInteger(start) || !Number.isSafeInteger(updated) || (end !== null && (!Number.isSafeInteger(end) || end < start))) return null;
  const safe = typeof title === 'string' && !/[<>@\x00-\x1f]|https?:|\d+\.\d+\.\d+\.\d+/i.test(title) ? title.slice(0,160) : kind;
  return {id,title:safe,start,end,status,updated,kind,url:'https://www.' + property + 'status.com/incidents/' + id};
}
