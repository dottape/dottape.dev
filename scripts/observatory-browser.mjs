import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { copy, metricName } from '../apps/docs/portals/observatory-labels.mjs';

const { chromium, webkit } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const live = process.argv.includes('--live');
const base = live ? 'https://stats.dottape.dev/' : 'http://127.0.0.1:8818/stats/';
const folder = 'output/playwright/observatory';
const sections = ['overview', 'music', 'web', 'github', 'network', 'infrastructure', 'transparency'];
const time = ms => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
await mkdir(folder, { recursive: true });

async function compareReport(page, lang, section) {
  const sourceTable = page.locator('.obs > .obs-table');
  await sourceTable.focus();
  await page.keyboard.press('ArrowRight');
  assert.ok(await sourceTable.evaluate(el => el === document.activeElement));
  const path = await page.locator('.obs-links a', { hasText: /^JSON$/ }).getAttribute('href');
  const endpoint = new URL(path, page.url());
  const resource = section === 'transparency' ? 'methodology' : section;
  assert.equal(endpoint.origin + endpoint.pathname, base + 'api/analytics/v1/' + resource);
  const response = await page.request.get(endpoint.href, { maxRedirects: 0 });
  assert.equal(response.status(), 200, endpoint.href);
  const data = await response.json();
  if (section === 'transparency') {
    assert.deepEqual(await page.locator('.obs dt code').allTextContents(), data.metrics.map(m => m.id));
    return;
  }
  const actual = await page.locator('.obs details table tbody tr').evaluateAll(rows => rows.map(row => {
    const [property, dimension, period, value] = Array.from(row.cells, cell => cell.textContent);
    return [row.closest('table').getAttribute('aria-label'), property, dimension, period, value.split(' · ')[0]];
  }));
  const names = new Map(data.properties.map(p => [p.id, p.name]));
  const expected = data.rows.map(row => [
    metricName(row.metric, lang), names.get(row.property) ?? row.property,
    Object.entries(row.dimensions).map(([k, v]) => k + ' = ' + v).join(', ') || '—',
    time(row.start) + ' – ' + time(row.end), Number.isFinite(row.value) ? String(row.value) : '—',
  ]);
  assert.deepEqual(actual.sort(), expected.sort(), page.url());
  if (!actual.length) {
    assert.ok(await page.locator('.obs [role=status]').isVisible(), page.url());
    return;
  }
  const details = page.locator('.obs details').first();
  const summary = details.locator('summary');
  await summary.focus();
  if (!(await details.evaluate(el => el.open))) await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  assert.ok(await details.locator('.obs-table').evaluate(el => el === document.activeElement));
  assert.ok(await details.locator('tbody th[scope=row]').first().isVisible());
}

for (const engine of [chromium, webkit]) {
  const mobile = engine === webkit;
  const browser = await engine.launch();
  try {
    const context = await browser.newContext({
      javaScriptEnabled: false, serviceWorkers: 'block',
      viewport: { width: mobile ? 360 : 1160, height: 860 }, colorScheme: mobile ? 'dark' : 'light',
    });
    const violations = [];
    await context.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      if (!['GET', 'HEAD'].includes(request.method()) || url.pathname.endsWith('.tape') ||
          /cloudflareinsights|\/cdn-cgi\/rum|beacon/i.test(url.href) || request.resourceType() === 'ping') {
        violations.push([request.method(), url.origin, url.pathname]);
        return route.abort();
      }
      return route.continue();
    });
    const page = await context.newPage();
    let checks = 0;
    for (const lang of ['en', 'it', 'fr', 'es']) {
      const prefix = base + (lang === 'en' ? '' : lang + '/');
      for (const section of sections) {
        const url = prefix + '?section=' + section;
        const response = await page.goto(url);
        assert.equal(response.status(), 200, url);
        assert.equal(await page.locator('html').getAttribute('lang'), lang);
        assert.equal(await page.locator('h1').count(), 1);
        assert.equal(await page.locator('.obs-nav a[aria-current]').getAttribute('href'), '?section=' + section);
        assert.equal(await page.locator('.obs-nav a').count(), sections.length);
        assert.equal(await page.locator('script[src*="cloudflareinsights"], [data-cf-beacon]').count(), 0);
        if (section !== 'music') {
          assert.equal(await page.locator('h1').textContent(), copy[lang].sections[sections.indexOf(section)]);
          assert.ok(await page.locator('.obs-stamp').isVisible(), url);
          assert.ok(await page.locator('.obs > .obs-table[tabindex="0"] table thead th[scope=col]').count() > 0);
          if (lang === 'it' && section === 'network') {
            await page.screenshot({ path: folder + '/network-' + engine.name() + '.png', caret: 'initial' });
          }
          if (lang === 'en') await compareReport(page, lang, section);
        }
        assert.ok(await page.evaluate(() => document.styleSheets.length && document.documentElement.scrollWidth <= innerWidth), url);
        assert.deepEqual(await context.cookies().then(items => items.map(c => c.name)), [], url);
        assert.deepEqual(violations, [], url);
        checks++;
      }
    }
    console.log(engine.name(), checks, 'read-only Observatory checks passed without JavaScript');
  } finally { await browser.close(); }
}
