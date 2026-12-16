// Run from the repository root with local Wrangler on 8793 and PLAYWRIGHT_MODULE
// pointing to an installed Playwright index.mjs. Pass --live to verify a release.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';

const playwright = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const site = 'https://dottape.dev';
const host = 'https://unstream.app';
const local = process.env.LOCAL_DOCS ?? 'http://127.0.0.1:8793';
const frame = 'iframe[data-unstream]';
const live = process.argv.includes('--live');
const shots = live ? 'output/playwright/live' : 'output/playwright';
const sample = await readFile('examples/harbour-lights/harbour-lights.tape');
const file = { name: 'local-check.tape', mimeType: 'application/octet-stream', buffer: sample };
await mkdir(shots, { recursive: true });

async function check(engine) {
  const browser = await playwright[engine].launch();
  const context = await browser.newContext({
    locale: 'en-US', reducedMotion: 'reduce', viewport: { width: 1360, height: 900 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(40000);
  const deck = page.frameLocator(frame);
  const send = page.locator('#unstream-send');
  const ready = () => page.locator('#unstream-send:enabled').waitFor();
  const shot = async name => {
    // Let the cross-origin compositor paint after scrolling the deck into view.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.screenshot({ path: `${shots}/unstream-${engine}-${name}.png` });
  };
  const transfers = () => deck.locator('html').evaluate(() => window.transfers);
  const localPlay = async () => {
    await page.locator('#preview summary').press('Enter');
    const before = await page.locator('#position').evaluate(el => el.value);
    await page.locator('#play').click();
    await page.waitForFunction(previous => document.querySelector('#position').value > previous, before);
    assert.equal(await page.locator('#play-error').textContent(), '');
  };
  const open = async (path, lang) => {
    await page.goto(site + path, { waitUntil: 'domcontentloaded' });
    await page.locator(frame).scrollIntoViewIfNeeded();
    await deck.locator(`html[lang="${lang}"] #player.closed`).waitFor();
    assert.equal(await page.locator(frame).count(), 1);
    assert.ok(await page.locator(frame).getAttribute('title'));
    assert.equal(await page.locator(frame).evaluate(f => f.offsetHeight), path.includes('examples/') ? 360 : 480);
    assert.equal(await deck.locator('#play.down').count(), 0, 'unexpected autoplay');
    for (const root of [page, deck]) {
      assert.ok(await root.locator('html').evaluate(el => el.scrollWidth <= innerWidth + 1), 'horizontal overflow');
    }
    const url = new URL(await page.locator(frame).getAttribute('src'));
    assert.equal(url.origin + url.pathname, host + '/embed/v1/');
    assert.equal(url.searchParams.get('lang'), lang);
    return url;
  };

  let blocked = false;
  let unsafe = false;
  const cors = new Set();
  // Keep the approved browser origin and real embedding policy. Before
  // deployment only DotTape resources are fulfilled by local Wrangler.
  page.on('response', response => {
    const url = new URL(response.url());
    if (url.origin === site && url.pathname.endsWith('.tape') && response.status() === 200 &&
        response.headers()['access-control-allow-origin'] === host &&
        response.headers()['content-type'] === 'application/octet-stream') cors.add(url.href);
  });
  await context.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.protocol === 'blob:' || url.protocol === 'data:') return route.continue();
    // Live Cloudflare browser checks and WebKit CSP reports are independent
    // of the player. Still check their bodies for the local test fixture.
    const edgeCheck = live && (
      (url.origin === site && url.pathname.startsWith('/cdn-cgi/challenge-platform/')) ||
      (url.origin === 'https://csp-reporting.cloudflare.com' && url.pathname === '/cdn-cgi/script_monitor/report')
    );
    const body = req.postDataBuffer();
    if ((!edgeCheck && req.method() !== 'GET') || req.url().includes(file.name) ||
        body?.includes(file.name) || body?.includes(sample)) {
      unsafe = true;
      return route.abort();
    }
    if (url.origin === host) return blocked ? route.abort() : route.continue();
    if (url.origin !== site) return route.abort();
    if (live) return route.continue();
    const origin = (await req.allHeaders()).origin;
    const response = await context.request.get(local + url.pathname + url.search, {
      headers: { 'Accept-Encoding': 'identity', ...(origin ? { Origin: origin } : {}) },
      maxRedirects: 0,
    });
    await route.fulfill({ response });
  });
  // Observe only the number and validity of transfers, never the file contents.
  await page.addInitScript(() => {
    window.transfers = [];
    addEventListener('message', ({ data }) => {
      if (data?.type === 'loadFile') window.transfers.push(data.file instanceof Blob);
    });
  });
  try {
    const demo = await open('/it/', 'it');
    assert.equal(demo.searchParams.get('layout'), 'full');
    assert.equal(demo.searchParams.get('tape'), 'demo');
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot('intro');
    await page.locator(frame).evaluate(el => el.scrollIntoView({ block: 'center' }));
    await shot('home');
    const theme = page.locator('starlight-theme-select select').first();
    await theme.selectOption('dark');
    await deck.locator('html[data-theme=dark]').waitFor();
    await theme.selectOption('light');
    await deck.locator('html[data-theme=light]').waitFor();

    await page.setViewportSize({ width: 390, height: 844 });
    const compact = await open('/fr/examples/', 'fr');
    assert.equal(compact.searchParams.get('layout'), 'compact');
    assert.ok(!compact.searchParams.has('tape'));
    // The Worker can route downloads to a replica while the player uses the bundled preview.
    const archive = name => page.locator(`a[download="${name}.tape"]`)
      .evaluate(a => new URL(a.dataset.preview || a.href, a.baseURI).href);
    const illustrated = await archive('harbour-lights-illustrated');
    const base = await archive('harbour-lights');
    assert.equal(compact.searchParams.get('src'), illustrated);
    assert.ok(cors.has(illustrated), 'missing illustrated archive CORS');
    await page.locator(frame).evaluate(el => el.scrollIntoView({ block: 'center' }));
    await shot('examples-mobile');
    // Also load the base edition through the real iframe, without changing site content.
    compact.searchParams.set('src', base);
    await page.locator(frame).evaluate((el, src) => { el.src = src; }, compact.href);
    await deck.locator('#open-app[href*="harbour-lights."]').waitFor({ state: 'attached' });
    await deck.locator('#player.closed').waitFor();
    assert.ok(cors.has(base), 'missing base archive CORS');

    await page.setViewportSize({ width: 1160, height: 900 });
    await open('/playground/?example=illustrated', 'en');
    await ready();
    await page.locator('#design').waitFor();
    await page.locator('#preview summary').press('Enter');
    await page.locator('#play:enabled').waitFor();
    for (const [index, side] of ['A', 'B'].entries()) {
      await page.locator('button#' + side.toLowerCase()).click();
      const mounted = page.locator(`#mounted[data-side="${side}"][data-face-type="full"]`);
      await mounted.waitFor();
      const art = page.locator('#labels img').nth(index);
      const full = mounted.locator('[data-face="full"]');
      assert.ok(await full.isVisible());
      assert.ok(await mounted.locator('.mechanism').isHidden());
      assert.equal(await full.getAttribute('href'), await art.getAttribute('src'));
      assert.equal(await full.getAttribute('preserveAspectRatio'), 'xMidYMid meet');
      assert.equal(await mounted.getAttribute('aria-description'), await art.getAttribute('alt'));
      assert.equal(await mounted.locator('#print').getAttribute('viewBox'), '0 0 1260 620');
      assert.ok(await mounted.locator('.sockets').isVisible());
      assert.match(await full.evaluate(el => getComputedStyle(el).maskImage), /spindle-holes/);
      assert.equal(await art.evaluate(el => getComputedStyle(el).maskImage), 'none');
      const holes = await mounted.locator('mask circle').evaluateAll(nodes =>
        nodes.map(el => ['cx', 'cy', 'r'].map(attr => Number(el.getAttribute(attr)))));
      assert.deepEqual(holes, [[242, 344, 66], [1022, 344, 66]]);
    }
    // Flipping at the start of A saves the end of B for this edition in every locale.
    // Restore the starting position before the fallback playback check reopens it.
    await page.locator('button#a').click();
    await page.locator('#mounted[data-side="A"][data-face-type="full"]').waitFor();
    assert.equal(await page.locator('#position').evaluate(el => el.value), 0);
    assert.deepEqual(await transfers(), []);
    await page.locator('#file').setInputFiles({ ...file, buffer: Buffer.from('invalid') });
    await page.locator('#error').waitFor();
    assert.ok(await send.isDisabled(), 'invalid input retained a previous transfer');
    assert.equal(await page.locator('#mounted image[href]').count(), 0, 'old artwork retained');
    assert.equal(await page.locator('#mounted[data-spindles]').count(), 0);
    assert.deepEqual(await transfers(), []);
    await page.locator('#file').setInputFiles(file);
    await page.locator('#design').waitFor({ state: 'hidden' });
    await ready();
    assert.deepEqual(await transfers(), [], 'selection transferred a file');
    const feedback = page.locator('#playground-feedback');
    assert.equal(await feedback.evaluate(el => el.hidden), true, 'selection or turning exposed feedback');
    await localPlay();
    assert.equal(await feedback.evaluate(el => el.hidden), false, 'local playback did not unlock feedback');
    await send.press('Enter');
    await deck.locator('#transfer[open]').waitFor();
    await page.evaluate(() => {
      window.postMessage({ namespace: 'unstream', version: 1, type: 'loaded', state: { loaded: true } }, location.origin);
    });
    assert.ok(await send.isDisabled());
    await shot('confirmation');
    assert.deepEqual(await transfers(), [true]);
    await deck.locator('#reject-file').press('Enter');
    await ready();
    await page.locator('#report').waitFor();
    assert.equal(await page.locator('#name').textContent(), file.name);
    assert.match(await page.locator('#unstream-status').textContent(), /cancelled/i);
    await send.click();
    await deck.locator('#accept-file').click();
    await ready();
    await deck.locator('#open-app:not([href*="tape=demo"])').waitFor({ state: 'attached' });
    assert.deepEqual(await transfers(), [true, true]);
    assert.equal(await deck.locator('#play.down').count(), 0);
    await deck.locator('#play').click();
    await deck.locator('#play.down').waitFor();
    await shot('playground');
    if (!await page.locator('#preview').evaluate(el => el.open)) await page.locator('#preview summary').click();
    await page.locator('#play').click();
    await deck.locator('#play.down').waitFor({ state: 'hidden' });

    if (process.env.PORTABLE_FIXTURES) {
      for (const codec of ['opus', 'flac']) {
        const buffer = await readFile(`${process.env.PORTABLE_FIXTURES}/tidal-hours-${codec}.tape`);
        // Changing a shared file resets the iframe and its transfer history.
        await page.locator('#file').setInputFiles({ ...file, buffer });
        await ready();
        assert.match(await page.locator('#profile').textContent(), /portable-alpha1/);
        assert.deepEqual(await transfers(), [], 'portable selection transferred a file');
        await send.click();
        await deck.locator('#reject-file').click();
        await ready();
        assert.match(await page.locator('#unstream-status').textContent(), /cancelled/i);
        await send.click();
        await deck.locator('#accept-file').click();
        await ready();
        assert.match(await page.locator('#unstream-status').textContent(), /Tape loaded/);
        assert.deepEqual(await transfers(), [true, true]);
        assert.equal(await deck.locator('#play.down').count(), 0);
        await deck.locator('#play').click();
        await deck.locator('#play.down').waitFor();
        await deck.locator('#stop').click();
        console.log(engine, codec, 'passed portable consent and playback');
      }
    }

    blocked = true;
    await page.goto(site + '/es/playground/');
    await page.locator(frame).scrollIntoViewIfNeeded();
    for (const id of ['download', 'download-design']) {
      if (id === 'download-design') await page.locator('#illustrated').click();
      await page.locator('#report').waitFor();
      assert.ok(await page.locator('#' + id).getAttribute('download'));
      await localPlay();
      await page.locator('#play').click();
    }
    assert.ok(await send.isDisabled());
    await page.locator('#unstream-retry').waitFor({ timeout: 40000 });
    assert.ok((await page.locator('#unstream-status').textContent()).trim());
    await shot('blocked');
    blocked = false;
    await page.locator('#unstream-retry').click();
    await ready();
    await deck.locator('html[lang=es] #player.closed').waitFor();
    assert.deepEqual(await transfers(), []);
    assert.ok(!unsafe, 'unexpected upload or filename in a request');
    console.log(engine, 'passed home, themes, both CORS archives, local file consent, playback, fallback and retry');
  } catch (error) {
    await shot('failure').catch(() => {});
    throw error;
  } finally {
    await browser.close();
  }
}

for (const engine of ['chromium', 'firefox', 'webkit']) {
  try {
    await check(engine);
  } catch (error) {
    console.error(engine, error);
    process.exitCode = 1;
  }
}
