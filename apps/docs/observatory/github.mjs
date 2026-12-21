import { appJwt } from '../github-jwt.mjs';

import { day } from './properties.mjs';
const count = value => Number.isSafeInteger(value) && value >= 0;
const community = (unit, description, kind = 'snapshot', quality = 'exact') =>
  ({ source: 'github', category: 'github', unit, kind, aggregation: 'last', quality, description });
const traffic = (unit, description, aggregation = 'last', kind = 'snapshot') =>
  ({ source: 'github-traffic', category: 'github', unit, kind, aggregation, quality: 'exact', description });

export const definitions = {
  github_stars: community('stars', 'Current stargazers.'),
  github_forks: community('forks', 'Current repository forks.'),
  github_watchers: community('watchers', 'Subscribers receiving repository notifications.'),
  github_contributors: community('contributors', 'GitHub contributor list, excluding anonymous contributors. GitHub may cache this count.'),
  github_open_issues: community('issues', 'Open issues calculated by subtracting open pull requests from GitHub’s combined count.', 'snapshot', 'derived'),
  github_open_pull_requests: community('pull requests', 'Currently open pull requests.'),
  github_releases: community('releases', 'Published releases including prereleases.'),
  github_asset_downloads: community('downloads', 'Cumulative downloads across assets of currently published releases. Removed assets disappear from this total.', 'counter', 'derived'),
  github_commits: community('commits', 'Default branch commits in the preceding 24 hours. Rolling windows overlap.'),
  github_discussions: community('discussions', 'Discussion count when enabled and accessible to the collector.'),
  github_views: traffic('views', 'Repository views per completed UTC day.', 'sum', 'counter'),
  github_unique_visitors: traffic('visitors', 'Distinct visitors within one UTC day. Counts cannot be added across days.'),
  github_clones: traffic('clones', 'Repository clones per completed UTC day.', 'sum', 'counter'),
  github_unique_cloners: traffic('cloners', 'Distinct cloners within one UTC day. Counts cannot be added across days.'),
  github_referrer_views: traffic('views', 'Views from GitHub’s top referrers in the trailing 14 days.', 'last', 'distribution'),
  github_path_views: traffic('views', 'Views grouped by section among GitHub’s top paths in the trailing 14 days.', 'last', 'distribution'),
};

export function hasApp(env) {
  return Boolean(env.OBS_GITHUB_APP_ID && env.OBS_GITHUB_INSTALLATION_ID && env.OBS_GITHUB_PRIVATE_KEY);
}

// Mint a short-lived, single-repository grant. Only the traffic task can
// request administration:read. There is no user OAuth or discussion bot fallback.
export async function grant({env,property,fetch}, traffic) {
  if (property.publicOnly) return;
  if (!hasApp(env)) return env.OBS_GITHUB_TOKEN;
  const {OBS_GITHUB_APP_ID:app,OBS_GITHUB_INSTALLATION_ID:installation,OBS_GITHUB_PRIVATE_KEY:key} = env;
  if (![app,installation].every(id=>/^[1-9]\d*$/.test(id))) throw new Error('Invalid app');
  const permissions = traffic ? {administration:'read'} : {
    contents:'read',pull_requests:'read',...(property.discussions ? {discussions:'read'} : {}),
  };
  const path = 'https://api.github.com/app/installations/'+installation+'/access_tokens';
  const response = await fetch(path,{
    method:'POST',redirect:'manual',headers:{Authorization:'Bearer '+await appJwt(app,key),
      'Content-Type':'application/json',Accept:'application/vnd.github+json','User-Agent':'DotTape-Observatory'},
    body:JSON.stringify({repositories:[property.repo.split('/')[1]],permissions}),
  });
  const result = await response.json();
  if (typeof result.token!=='string' || !result.token.trim() || !(Date.parse(result.expires_at)>Date.now()+60000) ||
      result.repositories?.length!==1 || result.repositories[0].full_name!==property.repo || result.repositories[0].private!==false ||
      Object.keys(permissions).some(k=>result.permissions?.[k]!=='read') ||
      Object.entries(result.permissions ?? {}).some(([k,v])=>v!=='read' || (k!=='metadata' && !Object.hasOwn(permissions,k)))) {
    throw new Error('Invalid reporting grant');
  }
  return result.token;
}

function client({ property: { repo }, fetch }, token) {
  if (!/^[\w-]+\/[\w.-]+$/.test(repo) || /\/\.{1,2}$/.test(repo)) throw new Error('Invalid repository');
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'DotTape-Observatory' };
  if (token) headers.Authorization = 'Bearer ' + token;
  return (path, body) => fetch('https://api.github.com' + (body ? '/graphql' : '/repos/' + repo + path), {
    headers, redirect: 'error', ...(body && { method: 'POST', body: JSON.stringify(body) }),
  });
}

// With one item per page the last page number is the count. Never follow remote links.
async function total(response) {
  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length > 1) return null;
  const links = response.headers.get('Link') || '';
  const last = links.match(/<([^>]+)>; rel="last"/);
  if (!last) return links.includes('rel="next"') ? null : rows.length;
  const page = Number(new URL(last[1]).searchParams.get('page'));
  return page > 0 ? page : null;
}

async function publicRepository(api, repo) {
  const metadata = await (await api('')).json();
  if (metadata.private !== false || metadata.full_name?.toLowerCase() !== repo.toLowerCase()) throw new Error('Public repository required');
  return metadata;
}

export async function collectGithub(options) {
  const { property: { repo }, now } = options;
  const token = await grant(options,false);
  const api = client(options,token);
  const metadata = await publicRepository(api, repo);
  const result = { observations: [] };
  function add(metric, value, start = now) {
    if (count(value)) result.observations.push({ metric, value, start, end: start === now ? now + 1 : now });
    else result.partial = true;
  }
  add('github_stars', metadata.stargazers_count);
  add('github_forks', metadata.forks_count);
  add('github_watchers', metadata.subscribers_count);
  const tasks = [
    async () => add('github_contributors', await total(await api('/contributors?per_page=1'))),
    async () => {
      const pulls = await total(await api('/pulls?state=open&per_page=1'));
      add('github_open_pull_requests', pulls);
      if (count(pulls) && count(metadata.open_issues_count)) add('github_open_issues', metadata.open_issues_count - pulls);
      else result.partial = true;
    },
    async () => {
      const start = now - day;
      const params = new URLSearchParams({ since: new Date(start).toISOString(), until: new Date(now).toISOString(), per_page: '1' });
      add('github_commits', await total(await api('/commits?' + params)), start);
    },
    async () => {
      const response = await api('/releases?per_page=100');
      const releases = await response.json();
      // A truncated list cannot prove a cumulative count.
      if (!Array.isArray(releases) || response.headers.get('Link')?.includes('rel="next"')) {
        result.partial = true;
        return;
      }
      const published = releases.filter(r => r.draft === false);
      add('github_releases', published.length);
      const assets = published.flatMap(r => r.assets);
      add('github_asset_downloads', assets.every(a => count(a?.download_count)) ?
        assets.reduce((sum, a) => sum + a.download_count, 0) : null);
    },
  ];
  if (metadata.has_discussions && token) tasks.push(async () => {
    const [owner, name] = repo.split('/');
    const response = await api('', {
      query: 'query($owner:String!,$name:String!){repository(owner:$owner,name:$name){discussions(first:1){totalCount}}}',
      variables: { owner, name },
    });
    add('github_discussions', (await response.json()).data?.repository?.discussions?.totalCount);
  });
  const outcomes = await Promise.allSettled(tasks.map(run => run()));
  if (outcomes.some(o => o.status === 'rejected')) result.partial = true;
  return result;
}

function section(repo, path) {
  if (typeof path !== 'string') return null;
  const clean = path.split(/[?#]/)[0].toLowerCase();
  const root = '/' + repo.toLowerCase();
  if (clean === root || clean === root + '/') return '/';
  if (!clean.startsWith(root + '/')) return '/other';
  const first = clean.slice(root.length + 1).split('/')[0];
  return ['issues', 'pull', 'pulls', 'releases', 'blob', 'tree', 'discussions', 'wiki', 'actions', 'commits'].includes(first)
    ? '/' + first : '/other';
}

export async function collectTraffic(options) {
  const { property: { repo }, now } = options;
  const token = await grant(options,true);
  if (!token) throw new Error('GitHub traffic credentials unavailable');
  const api = client(options,token);
  const result = { observations: [] };
  await publicRepository(api, repo);
  const endpoints = ['views', 'clones', 'popular/referrers', 'popular/paths'];
  const responses = await Promise.allSettled(endpoints.map(async path => (await api('/traffic/' + path)).json()));
  if (responses.every(r => r.status === 'rejected')) throw responses[0].reason;
  for (const [i, response] of responses.entries()) {
    const path = endpoints[i];
    const popular = path.startsWith('popular/');
    const rows = popular ? response.value : response.value?.[path];
    if (!Array.isArray(rows)) {
      result.partial = true;
      continue;
    }
    const groups = new Map();
    for (const row of rows) {
      if (!count(row?.count)) {
        result.partial = true;
        continue;
      }
      if (popular) {
        const label = path === 'popular/paths' ? section(repo, row.path) : row.referrer;
        if (typeof label !== 'string' || !label) {
          result.partial = true;
          continue;
        }
        groups.set(label, (groups.get(label) || 0) + row.count);
      } else {
        const start = Date.parse(row.timestamp);
        if (!Number.isFinite(start) || start % day || start > now) {
          result.partial = true;
          continue;
        }
        const end = start + day;
        if (end > now) continue;
        result.observations.push({ metric: 'github_' + path, value: row.count, start, end });
        const metric = path === 'views' ? 'github_unique_visitors' : 'github_unique_cloners';
        if (count(row.uniques)) result.observations.push({ metric, value: row.uniques, start, end });
        else result.partial = true;
      }
    }
    const paths = path === 'popular/paths';
    for (const [label, value] of groups) result.observations.push({
      metric: paths ? 'github_path_views' : 'github_referrer_views', value, start: now - 14 * day, end: now,
      dimensions: { [paths ? 'route' : 'referrer']: label },
    });
  }
  return result;
}
