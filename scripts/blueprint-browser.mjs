// Run against the local Workers or with --live. Visits are read-only.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { demos } from '../apps/docs/registry/pins.mjs';

const { chromium, webkit } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const live = process.argv.includes('--live');
const folder = 'output/playwright/blueprint/' + (live ? 'live/' : 'local/');
await mkdir(folder, { recursive: true });
const pages = [
  ['home', '', '', '.hero'], ['playground', '', 'playground/', '.columns:visible'],
  ['rfc', '', 'rfc/0006/'], ['studio', 'studio', '', '.layout'],
  ['registry', 'registry', '', '.portal-hero'], ['edition', 'registry', '?edition=' + demos[1].edition, '.registry-detail'],
  ['network', 'network', '', '.portal-hero'], ['stats', 'stats', '', '.portal-hero'],
];
for (const [engine, width, colorScheme] of [[chromium, 1240, 'light'], [chromium, 800, 'dark'], [webkit, 375, 'dark']]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    // Isolate layout from embedded players, third-party downloads and edge challenges.
    await page.route('**/*', route => {
      const request = route.request();
      const { hostname, pathname } = new URL(request.url());
      if (hostname === 'unstream.app' || pathname.startsWith('/cdn-cgi/')) return route.abort();
      if (!['GET', 'HEAD'].includes(request.method()) ||
          (pathname.endsWith('.tape') && !page.url().includes('/playground/'))) {
        errors.push(request.method() + ' ' + pathname);
        return route.abort();
      }
      return route.continue();
    });
    for (const [name, host, path, layout] of pages) {
      const base = live ? 'https://' + (host ? host + '.' : '') + 'dottape.dev/'
        : 'http://127.0.0.1:' + (!host ? '8793/' : host === 'studio' ? '8795/' : '8818/' + host + '/');
      const response = await page.goto(base + 'it/' + path);
      assert.equal(response.status(), 200, name);
      assert.equal(await page.locator('html').getAttribute('lang'), 'it');
      await page.locator('h1').first().waitFor();
      if (name === 'playground') {
        await page.locator('#edition').waitFor();
        if (width === 375) {
          const label = await page.locator('.modes label:has(#guest-mode)').boundingBox();
          const hint = await page.locator('#guest-hint').boundingBox();
          assert.ok(hint.y >= label.y + label.height, 'Put the guest hint below its switch');
        }
      }
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: folder + name + '-' + width + '.png', caret: 'initial' });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' overflow ' + width);
      if (layout && width !== 800) {
        const columns = await page.locator(layout).first().evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
        assert.equal(columns, width === 375 ? 1 : 2, name + ' columns at ' + width);
      }
      if (name !== 'rfc') {
        const gutter = await page.locator('main').first().evaluate(el => el.getBoundingClientRect().left);
        assert.ok(Math.abs(gutter - Math.max(20, width * .05)) <= 1, name + ' page edge at ' + width);
      }
      for (const badge of await page.locator('.dt-section-title:visible b:visible').all()) {
        const aligned = await badge.evaluate(el => {
          const index = el.parentElement.querySelector('.dt-index');
          return Math.abs(el.getBoundingClientRect().top - index.getBoundingClientRect().top) < 6;
        });
        assert.ok(aligned, name + ' section reading at ' + width);
      }
      if (!host) continue;
      const theme = page.locator('[data-dt-theme]');
      assert.ok(await theme.isVisible(), name + ' theme');
      const initial = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      const opposite = colorScheme === 'light' ? 'dark' : 'light';
      await theme.selectOption(opposite);
      await page.reload();
      assert.equal(await theme.inputValue(), opposite);
      assert.notEqual(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), initial);
      await theme.selectOption('auto');
      assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), initial);
    }
    assert.deepEqual(errors, []);
    console.log(engine.name(), width, colorScheme, pages.length, 'page compositions and theme checks passed');
  } finally { await browser.close(); }
}
