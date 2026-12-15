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
    reader.on('pageerror', error => leaks.push(error.message));
    await reader.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.method() !== 'GET') leaks.push(url.pathname);
      if (url.origin === 'https://community.dottape.dev' && url.pathname === '/widget') {
        return route.fulfill({ contentType:'text/html', body:'<!doctype html><body></body>' });
      }
      if (url.origin !== site.origin) return route.abort();
      if (!url.pathname.startsWith('/api/')) return route.continue();
      leaks.push(url.pathname);
      return route.abort();
    });
    for (const [prefix, id] of [['', '0006'], ['it/', '0007'], ['fr/', '0012'], ['es/', '0013']]) {
      await reader.goto(site.origin + '/' + prefix + 'rfc/' + id + '/#discussion');
      await reader.waitForSelector('#discussion');
      assert.equal(await reader.isVisible('#sign-in'), false);
      assert.ok(await reader.isVisible('#discussion > .panel svg'));
      assert.match(await reader.innerText('#discussion-title'), new RegExp(id));
      assert.equal(await reader.locator('#discussion :is(textarea,form,#local-reply,#copy-reply)').count(), 0);
      assert.ok(await reader.isVisible('#public-discussion'));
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
        await frame.scrollIntoViewIfNeeded();
        const theme = url.searchParams.get('theme') === 'light' ? 'dark' : 'light';
        await reader.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
        const body = frame.contentFrame().locator('body');
        await body.evaluate(() => {
          window.addEventListener('message', event => {
            if (event.data?.type === 'openheard:config') document.body.dataset.theme = event.data.config.theme;
          });
          parent.postMessage({type:'openheard:ready'}, '*');
          parent.postMessage({type:'openheard:height', height:512}, '*');
        });
        await frame.contentFrame().locator('body[data-theme="' + theme + '"]').waitFor({state:'attached'});
        await reader.waitForSelector('#discussion iframe[style*="512px"]');
      }
      assert.equal(await reader.getAttribute('#public-discussion', 'href'), target);
      assert.ok(await reader.locator('#discussion').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    }
    assert.deepEqual(leaks, []);
    await reader.close();
  }
  console.log('Single Openheard discussion and direct links verified in four locales with and without JavaScript.');
} finally {
  await browser.close();
}
