// Serve built files under the production origin in an isolated browser. Never contact Meta.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium, webkit } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const origin = 'https://dottape.dev';
const live = process.argv.includes('--live');
for (const [engine,width] of [[chromium,1280],[webkit,375]]) {
  const browser = await engine.launch();
  try {
    for (const prefix of ['', '/it', '/es', '/fr']) {
      const page = await browser.newPage({viewport:{width,height:812},serviceWorkers:'block'});
      page.setDefaultTimeout(20000);
      const path = prefix + '/ph/';
      const pixels = [], events = [], errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.route('**/*', async route => {
        const req = route.request(), url = new URL(req.url());
        if (url.hostname === 'www.facebook.com' && url.pathname === '/tr/') {
          pixels.push({url,headers:await req.allHeaders()});
          return route.fulfill({status:204});
        }
        if (url.origin !== origin) return route.abort();
        if (url.pathname === '/api/site/meta') {
          events.push({body:req.postDataJSON(),headers:await req.allHeaders()});
          return route.fulfill({status:204});
        }
        if (!['document','stylesheet','script','font','image'].includes(req.resourceType())) return route.abort();
        if (live) return route.continue();
        const file = 'apps/docs/dist' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : '');
        try { await readFile(file); return await route.fulfill({path:file}); } catch { return route.abort(); }
      });
      const visit = () => page.goto(origin+path+'?private=never-send#test');
      const panel = page.locator('#ad-settings');
      const opts = panel.locator('#ad-options');
      const choose = value => panel.locator('button[value="'+value+'"]').click();
      const change = () => panel.locator('button[aria-controls]').click();
      await visit();
      await opts.waitFor({state:'visible'});
      assert.ok(await panel.evaluate(el => el.getBoundingClientRect().top < innerHeight && document.documentElement.scrollWidth <= innerWidth+1));
      assert.equal(await panel.locator('a').getAttribute('href'),prefix+'/privacy/');
      await choose('no');
      await visit();
      await panel.waitFor({state:'visible'});
      assert.equal(await opts.isVisible(),false);
      assert.equal(pixels.length+events.length,0);
      await change();
      await choose('yes');
      await page.evaluate(() => document.addEventListener('click', e => e.preventDefault(),{once:true}));
      await page.locator('.actions a[href^="https://studio."]').click();
      await page.evaluate(() => document.addEventListener('click', e => e.preventDefault(),{once:true}));
      await Promise.all([
        page.waitForResponse(r => r.url() === origin+'/api/site/meta' && r.request().postDataJSON().event === 'ProductHuntClick'),
        page.waitForResponse(r => new URL(r.url()).searchParams.get('ev') === 'ProductHuntClick'),
        page.locator('a.product-hunt').click(),
      ]);
      assert.deepEqual(events.map(x=>x.body.event),['PageView','StudioClick','ProductHuntClick']);
      assert.equal(pixels.length,3);
      assert.equal(new Set(events.map(x=>x.body.id)).size,3);
      for (const {body,headers} of events) {
        const pixel = pixels.find(p => p.url.searchParams.get('eid')===body.id);
        assert.equal(pixel.url.searchParams.get('ev'),body.event);
        assert.equal(pixel.url.searchParams.get('id'),'1465042739047922');
        assert.equal(pixel.url.searchParams.get('dl'),origin+path);
        assert.equal(pixel.headers.referer,undefined);
        assert.ok(!JSON.stringify([body,headers,pixel]).includes('never-send'));
        assert.equal(headers.origin,origin);
        assert.ok((await page.context().cookies(origin+'/api/site/meta')).some(c => c.name==='dottape.meta' && c.value==='v1-yes' && c.secure));
        if ('sec-fetch-site' in headers) assert.equal(headers['sec-fetch-site'],'same-origin');
      }
      await change();
      await choose('no');
      await visit();
      await page.waitForLoadState('networkidle');
      assert.equal(pixels.length+events.length,6);
      assert.deepEqual(errors,[]);
      console.log(engine.name(),path,'reject, consent, three paired events, withdrawal OK');
      await page.close();
    }
  } finally { await browser.close(); }
}
