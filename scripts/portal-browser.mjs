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
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', e => { if (e.type() === 'error') errors.push([page.url(), e.text(), e.location()]); });
    for (const portal of ['network','registry','stats']) {
      const base = live ? 'https://' + portal + '.dottape.dev/' : 'http://127.0.0.1:8818/' + portal + '/';
      const cases = ['', 'it/', 'fr/', 'es/'];
      if (portal === 'registry') cases.push('it/?edition=' + demos[2].edition);
      if (portal === 'stats') cases.push('it/?view=downloads', 'it/?example=1&view=track');
      for (const path of cases) {
        const response = await page.goto(base + path);
        assert.equal(response.status(), 200, base + path);
        assert.equal(await page.locator('h1').count(), 1);
        assert.equal(await page.locator('html').getAttribute('lang'), path.split('/')[0] || 'en');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, base + path);
        assert.equal(await page.evaluate(() => !!document.styleSheets.length), true);
        if (path === 'it/') {
          if (!mobile) await page.screenshot({ caret: 'initial', path: folder + portal + '-' + engine.name() + '.png' });
          if (portal !== 'stats') assert.match(await page.locator('main').innerText(), /Harbour Lights/i);
        }
        if (path.includes('edition=')) assert.equal(await page.locator('a[download]').count(), 2);
      }
    }
    assert.deepEqual(errors, []);
    console.log(engine.name(), '15 portal checks passed');
  } finally { await browser.close(); }
}
