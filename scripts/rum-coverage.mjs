// Public root probes only. Never print raw headers, HTML, paths or beacon tokens.
const {chromium,webkit} = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const hosts = ['dottape.dev','studio.dottape.dev','registry.dottape.dev','stats.dottape.dev',
  'network.dottape.dev','community.dottape.dev','unstream.app'];
const insights = 'static.cloudflareinsights.com';

// Conservative check for these sites' explicit allowlists. This deliberately
// avoids treating unfamiliar CSP syntax as proof of availability.
function policyCheck(policies, directives, target, origin) {
  if (!policies.length) return 'absent';
  let result = 'allowed';
  for (const policy of policies) {
    const rules = policy.split(';').map(rule=>rule.trim().split(/\s+/));
    const rule = directives.map(key=>rules.find(r=>r[0]===key)).find(Boolean);
    if (!rule) continue;
    const tokens = rule.slice(1);
    if (tokens.includes("'strict-dynamic'")) { result='unknown'; continue; }
    if (tokens.some(t=>t==='*' || t==='https:' || t===target.href || t===target.origin ||
        t===target.host || (t==="'self'" && origin===target.origin))) continue;
    if (tokens.some(t=>t.includes('*') || t.endsWith('/'))) result='unknown';
    else return 'blocked';
  }
  return result;
}

async function probe(browser,host) {
  const origin = 'https://'+host;
  const context = await browser.newContext({serviceWorkers:'block',locale:'en-US'});
  try {
    let loads=0, submissions=0;
    await context.route('**/*',route=>{
      const req=route.request(), url=new URL(req.url());
      if (url.pathname.startsWith('/cdn-cgi/rum') || url.host==='cloudflareinsights.com') {
        submissions++;
        return route.abort();
      }
      if (req.method()!=='GET' || url.protocol!=='https:') return route.abort();
      if (url.host===insights && url.pathname.startsWith('/beacon.min.js') && req.resourceType()==='script') loads++;
      else if (url.origin!==origin || (req.isNavigationRequest() ? url.href!==origin+'/' :
        !['image','script','stylesheet','font'].includes(req.resourceType()) || url.pathname.startsWith('/api/'))) return route.abort();
      return route.continue();
    });
    const page=await context.newPage();
    const response=await page.goto(origin+'/',{timeout:20000});
    if (response.status()!==200 || page.url()!==origin+'/') throw Error('Unexpected root');
    const tags=await page.locator('script[data-cf-beacon],script[src*="static.cloudflareinsights.com/beacon.min.js"]').count();
    const policies=(await response.headerValues('content-security-policy')).flatMap(value=>value.split(','));
    policies.push(...await page.locator('meta[http-equiv="Content-Security-Policy" i]').evaluateAll(nodes=>nodes.map(n=>n.content)));
    const script=policyCheck(policies,['script-src-elem','script-src','default-src'],new URL('https://'+insights+'/beacon.min.js'),origin);
    const connect=policyCheck(policies,['connect-src','default-src'],new URL('/cdn-cgi/rum',origin),origin);
    const noTransform=/\bno-transform\b/i.test(response.headers()['cache-control'] ?? '');
    await page.goto('about:blank');
    return {tags,loads,submissions,script,connect,noTransform};
  } finally { await context.close(); }
}

console.log(new Date().toISOString());
for (const engine of [chromium,webkit]) {
  const browser=await engine.launch();
  try {
    for (const host of hosts) {
      try {
        const result=await probe(browser,host);
        console.log(engine.name(),host,JSON.stringify(result));
        if (result.tags>1 || result.loads>1) process.exitCode=1;
      } catch {
        console.error(engine.name(),host,'root audit incomplete');
        process.exitCode=1;
      }
    }
  } finally { await browser.close(); }
}
