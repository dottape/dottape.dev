// Run like discoverability-browser.mjs against a local build. Never send real credentials or comments.
import assert from 'node:assert/strict';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const site = new URL(process.argv[2] ?? 'http://127.0.0.1:8793');
assert.ok(site.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(site.hostname));
const browser = await chromium.launch();

try {
  const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 375, height: 900 } });
  page.setDefaultTimeout(10000);
  let rfc, vote, user, mirror, wrongTopic = false;
  const posts = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== site.origin) return route.abort();
    if (!url.pathname.startsWith('/api/')) return route.continue();
    if (url.search !== '?rfc=' + rfc) {
      errors.push(url.pathname + url.search);
      return route.abort();
    }
    if (url.pathname === '/api/community/thread') {
      const votes = { support: 5, revise: 1, oppose: 2 };
      if (vote) votes[vote]++;
      return route.fulfill({ json: {
        rfc: wrongTopic ? '0006' : rfc, enabled: true, comments: [], user, vote, votes, mirror, walletLogin: true, githubLogin: true,
      } });
    }
    const data = req.postDataJSON();
    posts.push({ path: url.pathname, data });
    if (url.pathname === '/api/community/vote') vote = data.vote;
    return route.fulfill({ json: { ok: true, status: 'published' } });
  });

  async function checkProviders(signedIn) {
    const ids = signedIn ? ['link-github', 'link-wallet'] : ['github', 'wallet-login'];
    for (const id of ids) {
      const button = page.locator('#' + id);
      const mark = button.locator('img');
      const github = id.includes('github');
      assert.ok(await button.isVisible());
      assert.ok((await button.innerText()).trim());
      assert.equal(await mark.getAttribute('alt'), '');
      assert.equal(await mark.getAttribute('src'), '/brands/' + (github ? 'github-invertocat-white' : 'eth-diamond-black') + '.svg');
      await mark.scrollIntoViewIfNeeded();
      await mark.evaluate(image => image.decode());
      assert.ok(await button.evaluate(el => el.offsetHeight >= 48 && el.scrollWidth <= el.clientWidth + 1));
      if (!github) {
        const checkbox = page.locator((signedIn ? '#wallet-link-form' : '#wallet-form') + ' input[required]');
        assert.equal(await checkbox.isChecked(), false);
        await button.click();
        assert.ok(await checkbox.evaluate(el => el.validity.valueMissing));
        assert.equal(posts.length, 0);
      }
    }
  }

  const topics = [
    ['', '0001'], ['it/', '0007'], ['fr/', '0006'], ['es/', '0012'],
    ['', '0013'], ['it/', '0014'], ['fr/', '0015'], ['es/', '0016'], ['', '0017'], ['it/', '0018'],
  ];
  for (const [prefix, id] of topics) {
    rfc = id;
    vote = user = null;
    mirror = id === '0006';
    const url = site.origin + '/' + prefix + 'rfc/' + id + '/';
    await page.goto(url);
    await page.waitForSelector('#vote-totals');
    assert.equal(await page.isVisible('#local-reply'), true);
    assert.ok(await page.isVisible('#sign-in .dt-sheet svg'));
    assert.match(await page.textContent('#discussion-title'), new RegExp(id));
    const status = await page.textContent('#discussion-status');
    assert.equal(status.includes('v0.2'), id >= '0007' && id <= '0012');
    if (id >= '0013') assert.match(status, /network|rete|réseau|red/);
    assert.equal(await page.textContent('#total-support'), '5');
    assert.equal(await page.isVisible('#vote-options'), false);
    assert.equal(await page.isVisible('#github-login small'), mirror);
    await checkProviders(false);
    assert.equal(await page.getAttribute('#discussion a', 'href'), '/' + prefix + 'decisions/');
    user = { alias: 'Guest', github: mirror };
    await page.reload();
    await page.waitForSelector('#vote-options');
    assert.equal(await page.isVisible('#local-reply'), false);
    assert.ok(await page.isVisible('#signed-in > div:first-child svg'));
    await page.click('#link-methods summary');
    await checkProviders(true);
    await page.click('#link-methods summary');
    assert.equal(await page.isVisible('#local-consent'), !mirror);
    assert.equal(await page.isVisible('#github-consent'), mirror);
    assert.ok(await page.locator('#discussion').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    for (const choice of ['support', 'revise', null]) {
      await page.click(choice ? '#vote-options [value="' + choice + '"]' : '#withdraw');
      await page.waitForSelector('#discussion:not([aria-busy]) #discussion-result:not(:empty)');
      assert.deepEqual(posts.pop(), { path: '/api/community/vote', data: { vote: choice } });
      assert.deepEqual(await page.locator('#vote-options [aria-pressed=true]').evaluateAll(nodes => nodes.map(n => n.value)),
        choice ? [choice] : []);
    }
    await page.fill('#write-comment textarea', 'Example');
    await page.check('#write-comment input');
    await page.click('#write-comment button');
    await page.waitForSelector('#discussion:not([aria-busy]) #discussion-result:not(:empty)');
    assert.deepEqual(posts.pop(), { path: '/api/community/comment', data: { body: 'Example', mirror } });
  }
  wrongTopic = true;
  await Promise.all([page.waitForResponse(r => r.url().includes('/api/community/thread?')), page.reload()]);
  await page.waitForSelector('#local-reply');
  assert.equal(await page.isVisible('#thread'), false);
  assert.equal(await page.isVisible('#discussion-title'), true);
  assert.deepEqual(errors, []);
  console.log(topics.length + ' localized RFCs, public totals, ' + (3 * topics.length) + ' vote changes and ' + topics.length + ' scoped comments verified with simulated API responses.');
  await page.close();

  const pilot = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 375, height: 900 } });
  let signedIn = false;
  await pilot.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== site.origin) return route.abort();
    if (url.pathname !== '/api/community/thread') return route.continue();
    return route.fulfill({ json: {
      rfc: '0006', enabled: true, commenting: false, mirror: true, githubLogin: true, walletLogin: false,
      user: signedIn ? { alias: 'Listener' } : null, comments: [], queue: [],
      votes: { support: 0, revise: 0, oppose: 0 }, vote: null,
    } });
  });
  for (signedIn of [false, true]) {
    if (signedIn) await pilot.reload();
    else await pilot.goto(site.origin + '/it/rfc/0006/#discussion');
    await pilot.waitForSelector('#poll');
    assert.equal(await pilot.isVisible('#pilot-description'), !signedIn);
    assert.equal(await pilot.isVisible('#github'), !signedIn);
    if (signedIn) {
      await pilot.click('#link-methods summary');
      assert.equal(await pilot.isVisible('#link-github'), true);
    }
    assert.equal(await pilot.isVisible('#wallet-form'), false);
    assert.equal(await pilot.isVisible('#wallet-link-form'), false);
    assert.equal(await pilot.locator('[data-mirror]:visible').count(), 0);
    assert.ok((await pilot.locator('#poll').boundingBox()).y < (await pilot.locator('#local-reply').boundingBox()).y);
    assert.equal(await pilot.isVisible('#request-code'), !signedIn);
    assert.equal(await pilot.isVisible('#vote-options'), signedIn);
    assert.equal(await pilot.isVisible('#local-reply'), true);
    assert.equal(await pilot.isVisible('#write-comment'), false);
  }
  await pilot.close();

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
      const rfc = url.searchParams.get('rfc');
      if (rfc === '0013') return route.fulfill({ status: 503 });
      return route.fulfill({ json: { rfc, enabled: false, mirror: false, comments: [], user: null, votes: { support: 0, oppose: 0, revise: 0 } } });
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
      const target = id === '0006' ? 'https://github.com/dottape/dottape.dev/discussions/2'
        : 'https://github.com/dottape/dottape.dev/issues/' +
        (id >= '0007' && id <= '0012' ? '1' : 'new?title=RFC%20' + id);
      await reader.locator('#local-reply textarea').first().fill(sample);
      if (javaScriptEnabled) {
        await reader.click('#copy-reply');
        await reader.waitForSelector('#copy-result:not(:empty)');
        const reply = prefix === 'it/' ? await reader.inputValue('#manual-copy') : await reader.evaluate(() => window.copiedReply);
        assert.ok(reply.includes('RFC ' + id) && reply.includes(sample));
        assert.equal(await reader.evaluate(text => JSON.stringify([localStorage, sessionStorage]).includes(text), sample), false);
      }
      assert.equal(await reader.getAttribute('#public-issue', 'href'), target);
      assert.ok(await reader.locator('#discussion').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    }
    assert.deepEqual(leaks, []);
    await reader.close();
  }
  console.log('Local reply checks passed in four locales with and without JavaScript, including manual copy and offline fallback.');
} finally {
  await browser.close();
}
