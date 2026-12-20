import assert from 'node:assert/strict';
import { demos } from '../apps/docs/registry/pins.mjs';
import { mkdir } from 'node:fs/promises';

const { chromium, webkit } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const live = process.argv.includes('--live');
const folder = 'output/playwright/portals/';
await mkdir(folder, { recursive: true });
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    const mobile = engine === webkit;
    const page = await browser.newPage({ viewport: { width: mobile ? 360 : 1160, height: 860 },
      colorScheme: mobile ? 'dark' : 'light' });
    const errors = [];
    const monitorReports = new Map();
    const monitored = new Set();
    let checks = 0;
    page.on('request', request => {
      if (new URL(request.url()).pathname.endsWith('.tape')) errors.push('Unexpected archive request');
    });
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', response => {
      if (!live || response.request().resourceType() !== 'document') return;
      const policy = response.headers()['content-security-policy-report-only'];
      if (policy?.includes('report-uri https://csp-reporting.cloudflare.com/cdn-cgi/script_monitor/report?')) {
        monitored.add(new URL(response.url()).origin);
      }
    });
    page.on('console', e => {
      if (e.type() !== 'error') return;
      // Cloudflare Script Monitor also reports permitted first-party loads.
      // Retain these diagnostics without printing ephemeral challenge URLs.
      const report = /^\[Report Only\] Refused to (?:load|connect to) (https:\/\/\S+) because /.exec(e.text());
      if (report) {
        const {origin, pathname} = new URL(report[1]);
        const challenge = pathname.startsWith('/cdn-cgi/challenge-platform/');
        if (monitored.has(origin) && origin === new URL(page.url()).origin &&
            (challenge || ['/blueprint-theme.js', '/refresh.js', '/live.js', '/cdn-cgi/speculation'].includes(pathname))) {
          const key = origin + (challenge ? '/cdn-cgi/challenge-platform/' : pathname);
          monitorReports.set(key, (monitorReports.get(key) ?? 0) + 1);
          return;
        }
      }
      errors.push([page.url(), e.text(), e.location()]);
    });
    for (const portal of ['network','registry','stats']) {
      const base = live ? 'https://' + portal + '.dottape.dev/' : 'http://127.0.0.1:8818/' + portal + '/';
      const cases = ['', 'it/', 'fr/', 'es/'];
      if (portal === 'registry') cases.push(...demos.map(pin => 'it/?edition=' + pin.edition));
      if (portal === 'stats') cases.push('it/?view=downloads', 'it/?period=7d&view=track', 'fr/?period=30d&view=author', 'es/?period=12m', '?period=all', 'it/?period=today');
      for (const path of cases) {
        const response = await page.goto(base + path);
        assert.equal(response.status(), 200, base + path);
        assert.equal(await page.locator('h1').count(), 1);
        assert.equal(await page.locator('html').getAttribute('lang'), path.split(/[/?]/)[0] || 'en');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, base + path);
        assert.equal(await page.evaluate(() => !!document.styleSheets.length), true);
        if (portal === 'network') {
          assert.equal(await page.locator('.network-downloads').getAttribute('href'), 'https://stats.dottape.dev/' + path + '#nodes');
          const diagram = await page.locator('.network-schematic > svg').boundingBox();
          const cover = await page.locator('.network-schematic .edition-cover').boundingBox();
          assert.ok(cover.width > 0 && cover.x > diagram.x + diagram.width / 2);
          assert.ok(cover.x + cover.width <= diagram.x + diagram.width * .68);
        }
        if (portal === 'stats') {
          const totals = page.locator('[data-live-totals] dd');
          assert.equal(await totals.count(), 2);
          for (const [index, section] of ['#players', '#nodes'].entries()) {
            const names = await page.locator(section + ' li span').allTextContents();
            assert.ok(names.includes(index ? 'tapes.dottape.dev' : 'Unstream Web'));
            const count = text => Number(text.replace(/[^0-9]/g, ''));
            const values = await page.locator(section + ' strong').allTextContents();
            assert.equal(values.reduce((sum, value) => sum + count(value), 0), count(await totals.nth(index).innerText()));
          }
          const players = await page.locator('#players').boundingBox();
          const nodes = await page.locator('#nodes').boundingBox();
          assert.ok(mobile ? nodes.y >= players.y + players.height : nodes.x >= players.x + players.width);
          if (path === 'it/' && !mobile) await page.locator('[data-live-sources]').screenshot({
            caret: 'initial', path: folder + 'sources-' + engine.name() + '.png',
          });
          assert.equal(await page.locator('.live-plot summary').count(), 1);
          await page.locator('.live-plot summary').click();
          const period = new URL(page.url()).searchParams.get('period') ?? 'live';
          const rows = await page.locator('.live-plot tbody tr').count();
          if (period === 'today' || period === 'all') assert.ok(rows > 0);
          else assert.equal(rows, { live: 24, '7d': 7, '30d': 30, '12m': 12 }[period]);
        }
        assert.equal(await page.locator('image[href$=".svg"], img[src*="cassette-"]').count(), 0);
        if (path === 'it/') {
          if (!mobile) await page.screenshot({ caret: 'initial', path: folder + portal + '-' + engine.name() + '.png' });
          if (portal !== 'stats') assert.match(await page.locator('main').innerText(), /Harbour Lights/i);
        }
        if (path.includes('edition=')) {
          assert.equal(await page.locator('a[download]').count(), 2);
          const gallery = page.locator('.edition-gallery');
          if (path.endsWith(demos[0].edition)) {
            assert.equal(await gallery.count(), 0);
          } else {
            const visible = gallery.locator('[data-face]:visible');
            const print = visible.locator('image:not(.edition-cover)');
            const faceA = await print.getAttribute('href');
            assert.match(faceA, /^\/art\/[a-f0-9]{64}\.png$/);
            const cover = visible.locator('.edition-cover');
            assert.equal(await cover.getAttribute('href'), await gallery.locator('.edition-switch a').getAttribute('href'));
            assert.equal(await visible.getAttribute('data-face'), 'A');
            await gallery.getByRole('radio', { name: 'Lato B', exact: true }).check();
            assert.equal(await visible.getAttribute('data-face'), 'B');
            assert.equal(page.url(), base + path);
            assert.notEqual(await print.getAttribute('href'), faceA);
            await gallery.locator('image').evaluateAll(images => Promise.all(images.map(image => {
              const resource = new Image();
              resource.src = image.getAttribute('href');
              return resource.decode();
            })));
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          }
        }
        checks++;
      }
    }
    if (monitorReports.size) console.warn(engine.name(), 'Script Monitor (report-only)', Object.fromEntries(monitorReports));
    assert.deepEqual(errors, []);
    console.log(engine.name(), checks, 'portal checks passed');
  } finally { await browser.close(); }
}
