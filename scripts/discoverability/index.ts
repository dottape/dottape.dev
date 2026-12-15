import { pathToFileURL } from 'node:url';
import { canonical, configure, draft, draftMarkdown, policyTokens, sample, simulations, type Config } from './config.ts';
import { client, type ResponseData } from './http.ts';
import { brokenLinks, inspect, metadataIssues, privateMaterial, type Page } from './inspect.ts';
import { certificate, dns } from './network.ts';
import { robots, sitemap } from './policy.ts';
import { report } from './report.ts';

const ok = ({ log, hop }: ResponseData, mime: string) => log.result === 'PASS' && hop.status === 200 &&
  hop.headers['content-type']?.split(';')[0].trim() === mime;
const varies = (r: ResponseData) => (r.hop.headers.vary ?? '').split(',').some(value => value.trim().toLowerCase() === 'accept');
const blocked = (r: ResponseData) => r.log.result === 'BLOCKED';
const observed = (r: ResponseData) => r.hop.error || ('HTTP ' + r.hop.status + (r.hop.challenge ? ' challenge' : ''));

export async function audit(config: Config) {
  const result = report(config);
  const { add, data } = result;
  const get = client(config, data.requests);
  const origin = new URL(config.origin);
  const remote = config.mode !== 'local';
  const production = config.mode === 'production';
  if (remote) {
    const records = await dns(origin.hostname);
    data.network.dns = records;
    const addresses = Array.isArray(records.A) || Array.isArray(records.AAAA);
    add('DNS', addresses ? 'PASS' : 'WARNING', 'A, AAAA and CNAME recorded in JSON');
    try {
      const cert = await certificate(origin, config.timeout);
      data.network.tls = cert;
      add('TLS', cert.daysLeft < 14 ? 'WARNING' : 'PASS', cert.daysLeft + ' days remaining');
    } catch {
      add('TLS', 'BLOCKED', 'Certificate or connection error. Check from a second network.');
    }
  } else add('DNS and certificate', 'NOT APPLICABLE', 'Loopback');
  if (production) {
    const redirect = await get('/', { http: true });
    const chain = redirect.log.attempts.map(hop => hop.status ?? 'unavailable').join(' → ');
    const status = blocked(redirect) ? 'BLOCKED' :
      redirect.log.final === canonical + '/' && ok(redirect, 'text/html') ? 'PASS' : 'FAIL';
    add('HTTPS redirect', status, 'HTTP ' + chain + (redirect.hop.challenge ? ' challenge' : ''));
  }

  const home = await get('/');
  add('Home', blocked(home) ? 'BLOCKED' : ok(home, 'text/html') ? 'PASS' : 'FAIL', observed(home));
  if (!ok(home, 'text/html')) {
    add('Following probes', 'NOT RUN', 'Home unavailable. Check network and edge events before retrying.');
    return result;
  }
  const head = await get('/', { method: 'HEAD' });
  add('HEAD', ok(head, 'text/html') && !head.hop.size ? 'PASS' : 'FAIL', observed(head));

  const policyFile = await get('/robots.txt');
  const policy = robots(policyFile.text);
  const index = '/sitemap-index.xml';
  const robotsOk = ok(policyFile, 'text/plain') && policy.sitemaps.includes(canonical + index);
  add('robots.txt', robotsOk ? 'PASS' : 'FAIL', 'Fetch and canonical Sitemap directive');
  const registry = await get(index);
  const maps = sitemap(registry.text, 'sitemapindex');
  const listed = new Set<string>();
  let valid = maps.length > 0 && maps.length <= 8 && ok(registry, 'application/xml');
  if (valid) for (const map of maps) {
    const xml = await get(map);
    const paths = sitemap(xml.text, 'urlset');
    if (!ok(xml, 'application/xml') || !paths.length) valid = false;
    for (const path of paths) {
      if (listed.has(path)) valid = false;
      listed.add(path);
    }
  }
  valid &&= sample.every(path => listed.has(path)) && listed.size <= 500;
  add('Sitemap', valid ? 'PASS' : 'FAIL', listed.size + ' canonical paths, limit 500');
  const paths = config.all && valid ? [...listed] : sample;
  const policyPaths = valid ? [...listed] : sample;
  const denied = policyTokens.filter(bot => policyPaths.some(path => !policy.allows(bot, path)));
  add('robots.txt policy', denied.length ? (config.mode === 'preview' ? 'NOT APPLICABLE' : 'FAIL') : 'PASS',
    denied.length ? 'Blocked: ' + denied.join(', ') : 'Public paths allowed');
  const signals = 'ai-train=yes, search=yes, ai-input=yes';
  const declarations = policyFile.text.match(/^Content-Signal:.*$/gim) ?? [];
  add('Content Signals', declarations.length === 1 && declarations[0].trim() === 'Content-Signal: ' + signals &&
    home.hop.headers['content-signal'] === signals ? 'PASS' : 'WARNING', 'Compared robots.txt and HTML header with owner policy');

  const pages = new Map<string, Page>();
  const missingGraph: string[] = [];
  const missingCard: string[] = [];
  let privateCount = 0;
  const previews = new Set<string>();
  const problems: string[] = [];
  let specification: ResponseData | undefined;
  for (const path of paths) {
    const response = path === '/' ? home : await get(path, { accept: 'text/html' });
    if (path === draft) specification = response;
    const { hop, log, text } = response;
    if (!ok(response, 'text/html') || log.final !== log.requested) {
      problems.push(path + ' ' + observed(response));
      if (blocked(response) || hop.status === null) break;
      continue;
    }
    const page = inspect(text, path);
    pages.set(path, page);
    if (privateMaterial(text)) privateCount++;
    for (const issue of metadataIssues(page, path, config.mode, hop.headers['x-robots-tag'])) problems.push(path + ' ' + issue);
    if (!page.structured) missingGraph.push(path);
    if (page.social && page.image?.startsWith(canonical + '/')) {
      const image = new URL(page.image);
      if (/^\/[\w./-]+\.(?:png|webp|jpe?g)$/.test(image.pathname) && image.href === canonical + image.pathname) {
        previews.add(image.pathname);
        continue;
      }
    }
    missingCard.push(path);
  }
  add('Static HTML and metadata', problems.length ? 'FAIL' : 'PASS',
    pages.size + ' pages checked. ' + problems.slice(0, 5).join(', '));
  add('URL coverage', pages.size === listed.size ? 'PASS' : 'PARTIAL', pages.size + '/' + listed.size + ' pages fetched');
  if (pages.size !== paths.length) {
    add('Following probes', 'NOT RUN', 'Page unavailable, redirected or blocked');
    return result;
  }
  const duplicate = ['title', 'description'].filter(k => new Set([...pages.values()].map(p => p[k as 'title' | 'description'])).size !== pages.size);
  add('Unique metadata', duplicate.length ? 'WARNING' : 'PASS', duplicate.join(', '));
  const coverage = (missing: string[], label: string) => (pages.size - missing.length) + '/' + pages.size + ' ' + label +
    (missing.length ? '. Check ' + missing.slice(0, 5).join(', ') : '');
  add('Schema.org graph', missingGraph.length ? 'WARNING' : 'PASS', coverage(missingGraph, 'pages with structured identifiers'));
  const targets = new Set(listed);
  if (listed.has('/open-finance/')) {
    const ledger = await get('/open-finance.csv', { accept: 'text/csv' });
    const valid = ok(ledger, 'text/csv') && ledger.log.final === ledger.log.requested &&
      /^id,as_of,paid_on,category,status,amount_eur,reference\r?\nOF-\d+,/.test(ledger.text);
    if (valid) targets.add('/open-finance.csv');
    if (privateMaterial(ledger.text)) privateCount++;
    add('Open Finance ledger', valid ? 'PASS' : 'FAIL', observed(ledger));
  }
  // Console links are valid only when their logged-out pages are reachable
  // and private. Never add them to the indexed content inventory.
  const invalidConsoles: string[] = [];
  for (const lang of ['en', 'it', 'fr', 'es']) {
    const path = lang === 'en' ? '/nodes/' : '/' + lang + '/nodes/';
    const response = await get(path);
    const page = inspect(response.text, path);
    const headers = response.hop.headers;
    const valid = !listed.has(path) && ok(response, 'text/html') && response.log.final === response.log.requested &&
      page.lang === lang && page.main && page.ids.has('request-code') && /\bnoindex\b/i.test(page.robots) &&
      /\bnoindex\b/i.test(headers['x-robots-tag'] ?? '') && /\bno-store\b/i.test(headers['cache-control'] ?? '');
    if (privateMaterial(response.text)) privateCount++;
    if (valid) targets.add(path);
    else invalidConsoles.push(path);
  }
  add('Private node consoles', invalidConsoles.length ? 'FAIL' : 'PASS',
    invalidConsoles.length ? invalidConsoles.join(', ') : 'Four login pages outside the sitemap, noindex and no-store');
  const errors = brokenLinks(pages, targets);
  add('Internal routes and fragments', errors ? 'FAIL' : 'PASS', errors + ' errors. Fragments checked on fetched pages.');
  let badImage = 0;
  const images = [...previews].slice(0, config.all ? 30 : 3);
  for (const path of images) {
    const image = await get(path, { method: 'HEAD' });
    if (image.hop.status !== 200 || !image.hop.headers['content-type']?.startsWith('image/')) badImage++;
  }
  add('Social previews', !missingCard.length && !badImage ? 'PASS' : 'WARNING',
    coverage(missingCard, 'pages with cards') + '. ' + images.length + ' image probes, ' + badImage + ' failed.');

  const missing = await get('/discoverability-missing-page/', { missing: true });
  add('Missing page', missing.hop.status === 404 && !missing.hop.challenge ? 'PASS' : 'FAIL', observed(missing));
  const slash = await get(draft.slice(0, -1));
  add('Trailing slash', slash.log.final !== config.origin + draft || !ok(slash, 'text/html') ? 'FAIL'
    : [301, 308].includes(slash.log.attempts[0].status!) ? 'PASS' : 'WARNING', 'Initial HTTP ' + slash.log.attempts[0].status);
  const md = await get(draft, { accept: 'text/markdown' });
  const direct = await get(draftMarkdown);
  const again = await get(draft, { accept: 'text/html, */*;q=0.8' });
  const draftPage = pages.get(draft)!;
  const same = ok(again, 'text/html') && inspect(again.text, draft).fingerprint === draftPage.fingerprint;
  const negotiated = ok(md, 'text/markdown') && ok(direct, 'text/markdown') && md.text === direct.text &&
    md.text.startsWith('# DotTape v0.2 ') && md.text.includes('portable-alpha1') && varies(md) && varies(again) && varies(specification!) && draftPage.markdown === draftMarkdown;
  add('HTML / Markdown / HTML', !same ? 'FAIL' : negotiated ? 'PASS' : 'WARNING',
    'Checked HTML stability, Vary, Markdown MIME, v0.2 core profile and direct document parity');
  for (const path of ['/llms.txt', '/llms-full.txt']) {
    const file = await get(path);
    const found = ok(file, 'text/plain') && file.text.startsWith('# DotTape') && file.text.includes(canonical + draftMarkdown);
    add(path, found ? 'PASS' : 'WARNING', observed(file));
    if (privateMaterial(file.text)) privateCount++;
  }
  if (privateMaterial(md.text) || privateMaterial(direct.text)) privateCount++;
  add('Private material markers', privateCount ? 'FAIL' : 'PASS', privateCount + ' suspected responses. Bodies omitted.');

  for (const bot of simulations) {
    if (!robotsOk || !policy.allows(bot, draft)) {
      add('Simulated ' + bot, 'NOT RUN', 'Policy missing or restrictive');
      continue;
    }
    const r = await get(draft, { agent: bot + '/1.0', accept: 'text/html' });
    const parsed = inspect(r.text, draft);
    const equivalent = ok(r, 'text/html') && r.log.requested === r.log.final && parsed.fingerprint === draftPage.fingerprint &&
      !metadataIssues(parsed, draft, config.mode, r.hop.headers['x-robots-tag']).length;
    add('Simulated ' + bot, equivalent ? 'PASS' : 'WARNING', observed(r) + (equivalent ? ', main text matches' : ', response differs'));
    if (blocked(r)) break;
  }
  for (const stage of ['Verified crawler identity', 'Search indexing', 'AI retrieval', 'AI citation']) {
    add(stage, 'NOT RUN', 'Requires independent evidence');
  }
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await audit(configure(process.argv.slice(2)));
    console.log(await result.save());
    if (result.failed()) process.exitCode = 1;
  } catch {
    // Invalid inputs and exceptions can include secret-bearing URLs.
    console.error('Discoverability run aborted. Check the mode, origin and writable report directory.');
    process.exitCode = 2;
  }
}
