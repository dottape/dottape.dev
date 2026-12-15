// Run like discoverability-browser.mjs against a local build. Never send real credentials or comments.
import assert from 'node:assert/strict';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const site = new URL(process.argv[2] ?? 'http://127.0.0.1:8793');
assert.ok(site.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(site.hostname));
const browser = await chromium.launch();

try {
  for (const javaScriptEnabled of [true, false]) {
    const reader = await browser.newPage({ javaScriptEnabled, serviceWorkers: 'block', viewport: { width: 375, height: 900 } });
    reader.setDefaultTimeout(7500);
    const leaks = [];
    const sample = 'private-example-974';
    reader.on('pageerror', error => leaks.push(error.message));
    await reader.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.method() !== 'GET' || url.href.includes(sample) || request.postData()?.includes(sample)) leaks.push(url.pathname);
      if (url.origin !== site.origin) return route.abort();
      if (!url.pathname.startsWith('/api/')) return route.continue();
      leaks.push(url.pathname);
      return route.abort();
    });
    await reader.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async value => {
        if (document.documentElement.lang === 'it') throw new Error('Permission denied');
        window.copiedReply = value;
      } },
    }));
    for (const [prefix, id] of [['', '0006'], ['it/', '0007'], ['fr/', '0012'], ['es/', '0013']]) {
      await reader.goto(site.origin + '/' + prefix + 'rfc/' + id + '/#discussion');
      await reader.waitForSelector('#local-reply');
      assert.equal(await reader.isVisible('#sign-in'), false);
      assert.ok(await reader.isVisible('#discussion > .panel svg'));
      assert.match(await reader.innerText('#discussion-title'), new RegExp(id));
      assert.equal(await reader.isVisible('#copy-reply'), javaScriptEnabled);
      assert.equal(await reader.locator('#local-reply textarea[data-prompt]').count(), 3);
      assert.equal(await reader.locator('#local-reply form').count(), 0);
      assert.equal(await reader.locator('#discussion a[href="/' + prefix + 'community/"]').count(), 1);
      const target = 'https://community.dottape.dev/p/' + Number(id);
      const frame = reader.locator('#discussion iframe');
      assert.equal(await frame.count(), javaScriptEnabled ? 1 : 0);
      if (javaScriptEnabled) {
        const url = new URL(await frame.getAttribute('src'));
        assert.equal(url.origin + url.pathname,'https://community.dottape.dev/widget');
        assert.equal(url.searchParams.get('post'),String(Number(id)));
        assert.equal(url.searchParams.get('lang'),prefix.slice(0,-1) || 'en');
        assert.equal(await frame.getAttribute('referrerpolicy'),'no-referrer');
        assert.ok(await frame.getAttribute('title'));
      }
      await reader.locator('#local-reply textarea').first().fill(sample);
      if (javaScriptEnabled) {
        await reader.click('#copy-reply');
        await reader.waitForSelector('#copy-result:not(:empty)');
        const reply = prefix === 'it/' ? await reader.inputValue('#manual-copy') : await reader.evaluate(() => window.copiedReply);
        assert.ok(reply.includes('RFC ' + id) && reply.includes(sample));
        assert.equal(await reader.evaluate(text => JSON.stringify([localStorage, sessionStorage]).includes(text), sample), false);
      }
      assert.equal(await reader.getAttribute('#public-discussion', 'href'), target);
      assert.ok(await reader.locator('#discussion').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    }
    assert.deepEqual(leaks, []);
    await reader.close();
  }
  console.log('Local reply checks passed in four locales with and without JavaScript, including manual copy and static Openheard links.');
} finally {
  await browser.close();
}
