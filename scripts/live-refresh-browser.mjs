// Run against the two local Workers. This check only reads public counters.
import assert from 'node:assert/strict';
const { chromium, webkit } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.clock.install();
    await page.goto('http://127.0.0.1:8818/stats/it/?period=7d&view=track');
    const summary = page.locator('.live-plot summary');
    await summary.click();
    await summary.focus();
    await page.locator('[data-live-dashboard]').evaluate(element => { element.dataset.original = 'yes'; });
    for (const step of [1,2]) {
      await page.locator('[data-live-sources]').evaluate(element => { element.dataset.original = 'yes'; });
      await page.locator('[data-live-totals]').evaluate(element => { element.dataset.original = 'yes'; });
      await page.clock.fastForward(30000);
      await page.locator('[data-live-totals]:not([data-original])').waitFor({ timeout: 5000 });
      assert.equal(await page.locator('[data-live-sources]:not([data-original])').count(), 1);
      assert.equal(await page.locator('[data-live-dashboard][data-original]').count(), step === 1 ? 1 : 0);
      assert.equal(await page.locator('details[open] summary:focus').count(), 1);
      assert.equal(await page.locator('.live-plot tbody tr').count(), 7);
    }
    assert.deepEqual(errors, []);
    console.log(engine.name(), '30s totals, 60s chart, table remains open and focused');
  } finally { await browser.close(); }
}
