import { day } from './properties.mjs';
import { label } from './privacy.mjs';

// Restrict collection to public document navigations on the docs Worker.
// Classify synchronously so only the domain leaves the request handler.
export function referringDomain(request, response) {
  if (request.headers.get('DNT') === '1' || request.headers.get('Sec-GPC') === '1' ||
      !label('page',new URL(request.url).pathname) || request.method !== 'GET' || new URL(request.url).origin !== 'https://dottape.dev' ||
      response.status !== 200 || !response.headers.get('Content-Type')?.toLowerCase().startsWith('text/html') ||
      request.headers.get('Sec-Fetch-Dest') !== 'document' ||
      request.headers.has('Sec-Purpose') || request.headers.has('Purpose')) return null;
  const raw = request.headers.get('Referer');
  if (!raw || !/^https?:\/\//i.test(raw)) return null;
  const domain = label('referrer',raw);
  return domain && domain !== 'dottape.dev' && !domain.endsWith('.dottape.dev') ? domain : null;
}

export async function increment(env,domain,now) {
  if (!domain || label('referrer',domain)!==domain || !env.OBS_LIMIT ||
    !(await env.OBS_LIMIT.limit({key:'referral-budget'})).success) return;
  await env.REGISTRY.prepare(`INSERT INTO obs_referral_day VALUES(?,?,1)
    ON CONFLICT(start,domain) DO UPDATE SET requests=requests+1`)
    .bind(Math.floor(now/day)*day,domain).run();
}

export async function collectReferrals({env,now}) {
  const end = Math.floor(now/day)*day, start = end-day;
  const minimum = Number(env.OBS_THRESHOLD);
  // No denominator or residual is published for this source. Small categories
  // cannot be inferred by subtracting domains from a referral total.
  const [closed] = await env.REGISTRY.batch([
    env.REGISTRY.prepare('SELECT domain,requests FROM obs_referral_day WHERE start=? AND requests>=? ORDER BY domain')
      .bind(start,Number.isSafeInteger(minimum) ? Math.max(10,minimum) : 10),
    env.REGISTRY.prepare('DELETE FROM obs_referral_day WHERE start<?').bind(start),
  ]);
  return {observations:closed.results.map(r=>({metric:'web_referrals',start,end,value:r.requests,dimensions:{referrer:r.domain}}))};
}
