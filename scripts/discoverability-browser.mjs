// Run from the repository root with PLAYWRIGHT_MODULE pointing to an installed Playwright index.mjs.
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';
import { draft } from './discoverability/config.ts';

const playwright = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const { values } = parseArgs({ options: { 'base-url': { type: 'string' }, live: { type: 'boolean' } } });
const site = 'https://dottape.dev';
const base = new URL(values.live ? site : values['base-url'] ?? 'http://127.0.0.1:8793');
if (base.href !== base.origin + '/' || (base.origin !== site &&
    !(base.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname)))) {
  throw new Error('Use a loopback HTTP origin or https://dottape.dev');
}
const paths = ['/', draft, '/spec/v0.1/', '/playground/', '/glossary/', '/examples/', '/founding-contributors/', '/it' + draft, '/fr/glossary/', '/es/'];
const report = {
  timestamp: new Date().toISOString(), origin: base.origin, blockedRequests: 0,
  checks: [], lab: [], errors: [],
  scope: 'Sampled reflow and keyboard checks, not a WCAG audit. 640 CSS px simulates reflow at 200% of 1280 px. Chromium lab samples only, no field INP.',
};

async function isolatedContext(browser, options) {
  const context = await browser.newContext({ locale: 'en-US', serviceWorkers: 'block', ...options });
  await context.route('**/*', route => {
    const req = route.request();
    if (new URL(req.url()).origin === base.origin && ['HEAD', 'GET'].includes(req.method())) return route.continue();
    report.blockedRequests++;
    return route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());
  return context;
}

async function accessibility(engine, browser) {
  const context = await isolatedContext(browser, {
    javaScriptEnabled: false, reducedMotion: 'reduce', viewport: { width: 320, height: 800 },
  });
  const page = await context.newPage();
  for (const path of paths) {
    await page.setViewportSize({ width: 320, height: 800 });
    const response = await page.goto(new URL(path, base).href);
    // macOS WebKit uses Option+Tab to include links in keyboard traversal.
    await page.keyboard.press(engine === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab');
    const result = await page.evaluate(() => {
      const main = document.querySelector('main');
      const focus = document.activeElement;
      const style = getComputedStyle(focus);
      const visible = el => el.getClientRects().length && getComputedStyle(el).visibility === 'visible';
      return {
        canonical: document.querySelector('link[rel=canonical]')?.href,
        h1: main?.querySelector('h1')?.innerText.trim(), lang: document.documentElement.lang,
        textLength: main?.innerText.trim().length ?? 0,
        landmarks: document.querySelectorAll('main').length,
        headings: document.querySelectorAll('h1').length,
        links: [...document.links].filter(a => visible(a) && a.origin === location.origin && a.pathname !== location.pathname).length,
        missingAlt: document.querySelectorAll('img:not([alt])').length,
        unnamedFrames: [...document.querySelectorAll('iframe')].filter(el => !el.title.trim()).length,
        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        focus: focus !== document.body && visible(focus) && focus.matches(':focus-visible') ? focus.tagName : null,
        focusOutline: style.outlineStyle !== 'none' || style.boxShadow !== 'none',
        focusName: focus.getAttribute('aria-label') || focus.labels?.[0]?.innerText.trim() || focus.innerText.trim().slice(0, 60),
        width320: document.documentElement.scrollWidth,
      };
    });
    await page.setViewportSize({ width: 640, height: 450 });
    result.width640 = await page.evaluate(() => document.documentElement.scrollWidth);
    const checks = {
      status: response.status() === 200, canonical: result.canonical === site + path,
      lang: result.lang === (path.match(/^\/(it|fr|es)\//)?.[1] ?? 'en'),
      main: result.landmarks === 1 && result.textLength >= 100,
      heading: result.headings === 1 && !!result.h1, links: result.links > 0,
      images: !result.missingAlt, frames: !result.unnamedFrames, motion: result.reducedMotion,
      keyboard: !!result.focus && !!result.focusName && result.focusOutline, reflow: result.width320 <= 320 && result.width640 <= 640,
    };
    if (path === '/founding-contributors/') {
      const portrait = page.locator('button[popovertarget="credit-001"]').first();
      const detail = page.locator('#credit-001');
      await portrait.focus({ timeout: 5000 });
      await page.keyboard.press('Enter');
      await detail.waitFor({ state: 'visible', timeout: 5000 });
      await page.keyboard.press('Escape');
      await detail.waitFor({ state: 'hidden', timeout: 5000 });
    }
    const failed = Object.keys(checks).filter(key => !checks[key]);
    report.checks.push({ engine, path, ...result, status: response.status(), failed });
    if (failed.length) report.errors.push(`${engine} ${path} ${failed.join(', ')}`);
  }
  await context.close();
}

async function homepageLanguage(engine, browser) {
  for (const javaScriptEnabled of [true, false]) {
    const context = await isolatedContext(browser, { locale: 'it-IT', javaScriptEnabled });
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    await page.goto(base.href + '?source=test');
    assert.equal(page.url(), base.href + 'it/?source=test');
    if (javaScriptEnabled) {
      const select = page.locator('[data-language] select').first();
      await select.selectOption('/');
      await page.waitForURL(base.href + '?source=test');
      await page.goto(base.href);
      assert.equal(page.url(), base.href, 'English selection must survive a fresh visit');
      await select.selectOption('/fr/');
      await page.waitForURL(base.href + 'fr/');
      await page.goto(base.href);
      assert.equal(page.url(), base.href + 'fr/', 'Saved French must override Italian');
    } else {
      await page.locator('noscript a[hreflang=en]').first().click();
      await page.waitForURL(base.href + '?lang=en');
    }
    await page.goto(base.origin + draft);
    assert.equal(page.url(), base.origin + draft);
    report.checks.push({ engine, path: '/', locale: 'it-IT', javaScriptEnabled, failed: [] });
    await context.close();
  }
}

function observeLab() {
  const metrics = window.lab = { lcpMs: null, cls: 0, interactionSamplesMs: [] };
  let first = 0, last = 0, score = 0;
  for (const type of ['largest-contentful-paint', 'layout-shift', 'event']) {
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        if (type === 'largest-contentful-paint') metrics.lcpMs = entry.startTime;
        if (type === 'layout-shift' && !entry.hadRecentInput) {
          if (!score || entry.startTime - last >= 1000 || entry.startTime - first >= 5000) {
            first = entry.startTime;
            score = 0;
          }
          last = entry.startTime;
          score += entry.value;
          metrics.cls = Math.max(metrics.cls, score);
        }
        if (type === 'event' && entry.interactionId) metrics.interactionSamplesMs.push(entry.duration);
      }
    }).observe({ type, buffered: true, durationThreshold: 16 });
  }
}

async function lab(browser) {
  const context = await isolatedContext(browser, { viewport: { width: 1366, height: 840 } });
  await context.addInitScript(observeLab);
  const page = await context.newPage();
  for (const path of ['/', draft, '/playground/']) {
    await page.goto(new URL(path, base).href);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.waitForTimeout(1400); // Sample the initial view before keyboard input ends LCP observation.
    await page.keyboard.press('Tab');
    await page.waitForTimeout(350);
    const metrics = await page.evaluate(() => {
      const resources = performance.getEntriesByType('resource').filter(r => new URL(r.name).origin === location.origin);
      const [nav] = performance.getEntriesByType('navigation');
      const sum = re => resources.filter(r => re.test(new URL(r.name).pathname)).reduce((n, r) => n + r.encodedBodySize, 0);
      const [input] = performance.getEntriesByType('first-input');
      return {
        ...window.lab, ttfbMs: nav.responseStart, htmlBytes: nav.encodedBodySize,
        firstInputDurationMs: input?.duration ?? null, firstInputDelayMs: input ? input.processingStart - input.startTime : null,
        jsBytes: sum(/\.m?js$/), cssBytes: sum(/\.css$/), fontBytes: sum(/\.(woff2?|ttf|otf)$/),
        imageBytes: sum(/\.(webp|avif|jpe?g|svg|png)$/),
        renderBlockers: resources.filter(r => r.renderBlockingStatus === 'blocking').map(r => new URL(r.name).pathname),
      };
    });
    const warnings = [];
    if (metrics.lcpMs === null || metrics.lcpMs > 2500) warnings.push('LCP missing or over 2500 ms');
    if (metrics.cls > 0.1) warnings.push('CLS over 0.1');
    for (const warning of warnings) console.warn(`WARNING ${path} ${warning}`);
    report.lab.push({ path, ...metrics, warnings });
  }
  await context.close();
}

for (const engine of ['chromium', 'firefox', 'webkit']) {
  let browser;
  try {
    browser = await playwright[engine].launch();
    await accessibility(engine, browser);
    if (engine === 'chromium') await lab(browser);
    await homepageLanguage(engine, browser);
  } catch (error) {
    report.errors.push(`${engine} ${error.message.split('\n')[0]}`);
  } finally {
    await browser?.close();
  }
}
await mkdir('output/discoverability', { recursive: true });
await writeFile('output/discoverability/browser.json', JSON.stringify(report, null, 2) + '\n');
console.log(`${report.checks.length} browser checks, ${report.lab.length} lab samples. See output/discoverability/browser.json`);
if (report.errors.length) {
  console.error(report.errors.join('\n'));
  process.exitCode = 1;
}
