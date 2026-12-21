import test from 'node:test';
import assert from 'node:assert/strict';
import { byProperty, kitIds } from '../apps/docs/observatory/properties.mjs';
import { collectGithub, collectTraffic, definitions } from '../apps/docs/observatory/github.mjs';
import { collectStatus } from '../apps/docs/observatory/status.mjs';

const now = Date.parse('2026-12-15T12:00:00Z');
const property = { repo: 'another-org/example' };
const metadata = {
  full_name: property.repo, private: false, subscribers_count: 7, watchers_count: 123,
  stargazers_count: 123, forks_count: 2, open_issues_count: 10, has_discussions: true,
};
const env = { OBS_GITHUB_TOKEN: 'fixture-only' };
const values = result => Object.fromEntries(result.observations.map(o => [o.metric, o.value]));
const multiple = n => Response.json([{}], { headers: { Link: '<https://api.github.com/list?per_page=1&page=' + n + '>; rel="last"' } });

test('public GitHub snapshots separate subscribers and stars, exclude PRs and draft assets', async () => {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push(init);
    const path = new URL(url).pathname.split('/').at(-1);
    if (path === 'contributors') return multiple(8);
    if (path === 'pulls') return multiple(3);
    if (path === 'commits') return Response.json([]);
    if (path === 'releases') return Response.json([
      { draft: false, assets: [{ download_count: 15 }, { download_count: 6 }] },
      { draft: true, assets: [{ download_count: 45 }] },
    ]);
    return Response.json(metadata);
  };
  const result = await collectGithub({ property, now, fetch, env: { GITHUB_TOKEN: 'discussion-only' } });
  assert.equal(calls.length, 5);
  assert.ok(calls.every(call => !call.headers.Authorization));
  assert.deepEqual(values(result), {
    github_stars: 123, github_forks: 2, github_watchers: 7, github_open_issues: 7,
    github_open_pull_requests: 3, github_contributors: 8, github_commits: 0,
    github_releases: 1, github_asset_downloads: 21,
  });
  assert.equal(result.observations.find(o => o.metric === 'github_commits').start, now - 86_400_000);
});

test('GitHub isolates rate limits and truncated lists and reads discussions when authorized', async () => {
  const result = await collectGithub({ property, now, env, fetch: async url => {
    if (url.endsWith('/graphql')) return Response.json({ data: { repository: { discussions: { totalCount: 5 } } } });
    if (url.endsWith(property.repo)) return Response.json(metadata);
    if (url.includes('/releases?')) return Response.json([], { headers: { Link: '<next>; rel="next"' } });
    throw new Error('Rate limited');
  } });
  assert.equal(result.partial, true);
  assert.deepEqual(values(result), { github_stars: 123, github_forks: 2, github_watchers: 7, github_discussions: 5 });
});

test('traffic requires dedicated credentials and a currently public repository', async () => {
  let calls = 0;
  const fetch = async () => { calls++; return Response.json({ ...metadata, private: true }); };
  await assert.rejects(collectTraffic({ property, env: {}, now, fetch }), /credentials/);
  assert.equal(calls, 0);
  await assert.rejects(collectTraffic({ property, env, now, fetch }), /Public repository/);
  assert.equal(calls, 1);
});

test('GitHub rereads completed UTC days without summing unique counts and groups popular sections', async () => {
  const rows = [13, 14, 15].map(d => ({ timestamp: '2026-12-' + d + 'T00:00:00Z', count: 40, uniques: 12 }));
  const fetch = async (url, init) => {
    if (init.headers.Authorization !== 'Bearer ' + env.OBS_GITHUB_TOKEN) throw new Error('No credentials');
    if (url.endsWith(property.repo)) return Response.json(metadata);
    if (url.endsWith('/views')) return Response.json({ views: rows });
    if (url.endsWith('/clones')) return Response.json({ clones: rows });
    if (url.endsWith('/referrers')) return Response.json([{ referrer: 'example.org', count: 30 }]);
    return Response.json([1, 2].map(n => ({ path: '/another-org/example/issues/' + n + '?secret=private', count: 16 })));
  };
  const result = await collectTraffic({ property, env, now, fetch, since: now - 1000 });
  assert.deepEqual(result, await collectTraffic({ property, env, now, fetch }));
  assert.equal(result.observations.length, 10);
  for (const metric of ['github_unique_cloners', 'github_unique_visitors']) {
    assert.equal(definitions[metric].aggregation, 'last');
    assert.deepEqual(result.observations.filter(o => o.metric === metric).map(o => o.value), [12, 12]);
  }
  assert.equal(values(result).github_path_views, 32);
  assert.deepEqual(result.observations.at(-1).dimensions, { route: '/issues' });
  assert.doesNotMatch(JSON.stringify(result), /secret|fixture-only/);
});

const created_at = '2026-12-10T12:00:00Z';
const incident = { id: 'notice', name: 'API issue', created_at, updated_at: created_at, status: 'investigating' };
const maintenance = { ...incident, id: 'work', status: 'scheduled', scheduled_for: created_at, scheduled_until: '2026-12-10T13:00:00Z' };

test('status retains provider reports, recognizes backfilled resolutions and excludes unknown components', async () => {
  const fetch = async url => {
    if (url.endsWith('/summary.json')) return Response.json({
      status: { indicator: 'minor' }, components: [{ name: 'API Requests', status: 'partial_outage' }, { name: 'Other', status: 'operational' }],
      incidents: [incident], scheduled_maintenances: [maintenance],
    });
    if (url.endsWith('/incidents.json')) return Response.json({ incidents: [{
      ...incident, started_at: '2026-12-10T12:10:00Z', resolved_at: created_at, updated_at: '2026-12-10T12:12:00Z', status: 'resolved',
    }] });
    return Response.json({ scheduled_maintenances: [maintenance] });
  };
  const result = await collectStatus({ property: { id: 'github' }, now, fetch });
  assert.deepEqual(values(result), {
    provider_status: 1, provider_component_status: 2, provider_active_incidents: 1, provider_scheduled_maintenance: 1,
  });
  assert.equal(result.observations.length, 4);
  assert.equal(result.incidents.length, 2);
  assert.equal(result.incidents[0].end, Date.parse(created_at));
  assert.equal(result.incidents[0].status, 'resolved');
  assert.equal(result.incidents[1].kind, 'maintenance');
});

test('unknown provider states and unavailable history remain partial, never healthy by default', async () => {
  const fetch = async url => {
    if (url.endsWith('/summary.json')) return Response.json({ status: { indicator: 'unknown' }, incidents: [incident] });
    throw new Error('offline');
  };
  const result = await collectStatus({ property: { id: 'cloudflare' }, now, fetch, since: now });
  assert.equal(result.partial, true);
  assert.deepEqual(values(result), { provider_active_incidents: 1 });
  assert.equal(result.incidents[0].end, null);
});

test('the reporting App requests short read grants for a single public repository, independently of the bot', async () => {
  const { grant } = await import('../apps/docs/observatory/github.mjs');
  const keys = await crypto.subtle.generateKey({
    name:'RSASSA-PKCS1-v1_5',hash:'SHA-256',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),
  },true,['sign','verify']);
  const pem = Buffer.from(await crypto.subtle.exportKey('pkcs8',keys.privateKey)).toString('base64');
  const env = {
    OBS_GITHUB_APP_ID:'123',OBS_GITHUB_INSTALLATION_ID:'456',
    OBS_GITHUB_PRIVATE_KEY:'-----BEGIN PRIVATE KEY-----\n'+pem+'\n-----END PRIVATE KEY-----',
    GITHUB_TOKEN:'unrelated',GITHUB_APP_ID:'321',
  };
  const property = {repo:'dottape/dottape.dev',discussions:true};
  let privateRepo = false, write = false;
  for (const traffic of [true,false]) {
    const fetch = async (url,options) => {
      assert.equal(url,'https://api.github.com/app/installations/456/access_tokens');
      const body = JSON.parse(options.body);
      assert.deepEqual(body.repositories,['dottape.dev']);
      assert.deepEqual(body.permissions,traffic ? {administration:'read'} :
        {contents:'read',pull_requests:'read',discussions:'read'});
      const jwt = options.headers.Authorization.slice(7).split('.');
      assert.equal(JSON.parse(Buffer.from(jwt[1],'base64url')).iss,'123');
      return Response.json({token:'lease',expires_at:new Date(Date.now()+3600000).toISOString(),
        permissions:{...body.permissions,metadata:'read',...(write ? {issues:'write'} : {})},
        repositories:[{full_name:property.repo,private:privateRepo}]});
    };
    assert.equal(await grant({env,property,fetch},traffic),'lease');
    privateRepo=true;
    await assert.rejects(grant({env,property,fetch},traffic),/Invalid reporting grant/);
    privateRepo=false;
    write=true;
    await assert.rejects(grant({env,property,fetch},traffic),/Invalid reporting grant/);
    write=false;
  }
  assert.equal(await grant({env:{GITHUB_TOKEN:'unrelated'},property},false),undefined);
});

test('the five public kits never request an installation grant or traffic data', async () => {
  assert.deepEqual(kitIds,['tapekit-swift','tapekit-kotlin','tapekit-qt','tapekit-js','account-kit']);
  for (const id of kitIds) {
    const property=byProperty.get(id);
    assert.deepEqual(property.sources,['github']);
    const calls=[];
    const fetch=async (url,init) => {
      calls.push([url,init.headers.Authorization]);
      return Response.json(url.endsWith('/'+id) ? {...metadata,full_name:'dottape/'+id,stargazers_count:0} : []);
    };
    const options={property,env,fetch,now};
    const result=await collectGithub(options);
    assert.equal(values(result).github_stars,0);
    await assert.rejects(collectTraffic(options),/credentials unavailable/);
    assert.equal(calls.length,5);
    assert.ok(calls.every(([url,token])=>url.startsWith('https://api.github.com/repos/dottape/'+id) && !token));
  }
});
