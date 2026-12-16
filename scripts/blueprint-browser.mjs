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
      if (name === 'home') {
        const [definition, draft] = await page.locator('#format > *').evaluateAll(items =>
          items.map(item => item.getBoundingClientRect().toJSON()));
        assert.ok(width > 900
          ? draft.left > definition.right && Math.abs(draft.top - definition.top) < 1
          : draft.top >= definition.bottom, 'Document index layout at ' + width);
      }
      if (name === 'home' && width > 900) {
        const intro = page.locator('.hero .intro');
        const fits = await intro.evaluate(el => el.scrollWidth <= el.clientWidth);
        assert.ok(fits, 'Home introduction must stay in its column at ' + width);
      }
      if (name === 'home' && width <= 680) {
        const narrow = await page.locator('main').evaluate(main => {
          const content = main.getBoundingClientRect();
          const items = main.querySelectorAll('.dt-sheet, .actions a, .community .guide, .official img, .official a');
          return [...items].filter(item => {
            const box = item.getBoundingClientRect();
            return Math.abs(box.left - content.left) > 1 || Math.abs(box.right - content.right) > 1;
          }).map(item => item.className || item.textContent.trim() || item.tagName);
        });
        assert.deepEqual(narrow, [], 'Home images and actions should span the content at ' + width);
        const footer = await page.locator('footer.site-footer').boundingBox();
        const body = await page.locator('main').boundingBox();
        assert.ok(Math.abs(footer.x - body.x) < 1 && Math.abs(footer.width - body.width) < 1, 'Match mobile content gutters');
        const groups = await page.locator('footer.site-footer nav > div').evaluateAll(nodes =>
          nodes.map(node => parseFloat(getComputedStyle(node).paddingBlockStart)));
        assert.ok(groups.length === 3 && groups.every(value => value >= 16), 'Separate mobile footer groups');
        const heights = await page.locator('.actions a, .community .guide, .official a, .launch-prompt:visible, footer.site-footer a:visible')
          .evaluateAll(links => links.map(link => link.getBoundingClientRect().height));
        assert.ok(heights.every(height => height >= 44), 'Home actions need a 44px touch target');
      }
      if (layout && width !== 800) {
        const columns = await page.locator(layout).first().evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
        assert.equal(columns, width === 375 ? 1 : 2, name + ' columns at ' + width);
      }
      if (name !== 'rfc') {
        const gutter = await page.locator('main').first().evaluate(el => el.getBoundingClientRect().left);
        const expected = !host && width <= 480
          ? Math.max(20, Math.min(24, width * .06)) : Math.max(20, width * .05);
        assert.ok(Math.abs(gutter - expected) <= 1, name + ' page edge at ' + width);
      }
      for (const badge of await page.locator('.dt-section-title:visible b:visible').all()) {
        const aligned = await badge.evaluate(el => {
          const index = el.parentElement.querySelector('.dt-index');
          return Math.abs(el.getBoundingClientRect().top - index.getBoundingClientRect().top) < 6;
        });
        assert.ok(aligned, name + ' section reading at ' + width);
      }
      if (!host && width <= 480) {
        const box = await page.locator('footer.site-footer').boundingBox();
        const gutter = Math.max(20, Math.min(24, width * .06));
        assert.ok(Math.abs(box.x - gutter) < 1 && Math.abs(width - box.x - box.width - gutter) < 1,
          name + ' footer must match both mobile gutters');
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
