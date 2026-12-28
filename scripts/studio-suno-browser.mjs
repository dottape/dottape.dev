// Local browser regression. All Studio and Suno operations stay inside the route mock.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { encodeWav } from './helpers/wav.mjs';

const automation = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const site = new URL(process.argv[2] ?? process.env.STUDIO_URL ?? 'http://127.0.0.1:8795');
assert.ok(['localhost', '127.0.0.1'].includes(site.hostname));
const wav = seconds => Buffer.from(encodeWav({
  sampleRate: 48000, numberOfChannels: 2, length: seconds * 48000,
  getChannelData: () => new Float32Array(seconds * 48000),
}));
const session = randomUUID(), id = randomUUID(), original = randomUUID();
const creator = { id: randomUUID(), name: 'Private artist', kind: 'artist', bio: '', revision: 1 };
const track = (title, seconds) => ({ title, seconds, sunoId: randomUUID() });
const plan = {
  title: 'Two sides', format: 'C30', publisher: 'Original label',
  sides: {
    A: [{ ...track('Already attached', 1), file: 'a1' }, track('Second sunrise', 1.25)],
    B: [track('Home again', 1.5)],
  },
  design: { pages: [{ title: 'Notes', text: 'Keep this booklet', kind: 'notes', track: { side: 'B', index: 0 } }] },
};
let saved = { id, revision: 7, project: plan, creator: creator.id, files: { a1: [original] } };
const audio = { A: wav(1.25), B: wav(1.5) };
const assets = new Map([[original, wav(1)]]);
const songs = [track('A <b>literal</b> title', 2), track('Last song', 3)];
const requests = [], downloads = [], dialogs = [], errors = [];
let approvals = [], ticket, available = false;

async function handle(route) {
  const req = route.request();
  const url = new URL(req.url());
  assert.equal(url.origin, site.origin, 'The browser must never call Suno or the media host directly');
  if (!url.pathname.startsWith('/api/')) {
    assert.equal(req.method(), 'GET');
    return route.continue();
  }
  const operation = req.method() + ' ' + url.pathname;
  requests.push(operation);
  assert.equal(url.search, '');
  const reply = (json, status = 200) => route.fulfill({ json, status });
  if (operation === 'GET /api/studio/workspace') {
    const summary = { id, revision: saved.revision, title: plan.title, format: plan.format, creator: creator.id, updated: Date.now() };
    return reply({ session, creators: [creator], projects: [summary] });
  }
  assert.equal(req.headers()['x-studio-session'], session);
  if (operation === 'GET /api/studio/projects/' + id) return reply(saved);
  if (operation === 'GET /api/studio/suno/status') return reply({ connected: true });
  if (operation === 'POST /api/studio/suno/library') {
    const body = req.postDataJSON();
    if (!Object.hasOwn(body, 'cursor')) return reply({ tracks: [songs[0]], cursor: 'next-page' });
    assert.deepEqual(body, { cursor: 'next-page' });
    return reply({ tracks: [songs[1]] });
  }
  if (operation === 'POST /api/studio/suno/disconnect') return reply({ connected: false });
  if (operation === 'POST /api/studio/suno/download') {
    const data = req.postDataJSON();
    downloads.push(data);
    const side = data.side;
    assert.ok(side === 'A' || side === 'B');
    const expected = { projectId: id, revision: saved.revision, side, index: side === 'A' ? 1 : 0, format: 'wav' };
    assert.ok(!saved.project.sides[side][expected.index].file, 'Never download an attached recording again');
    if (side === 'A' && !data.approval) {
      assert.deepEqual(data, expected);
      ticket = randomUUID();
      return reply({ error: 'requires_credit', approval: ticket }, 402);
    }
    if (side === 'A') {
      assert.ok(ticket, 'Approval must follow a credit challenge and may only be used once');
      expected.approval = ticket;
      ticket = undefined;
    }
    assert.deepEqual(data, expected);
    if (side === 'B' && !available) return reply({ error: 'quota_exhausted' }, 402);
    return route.fulfill({ contentType: 'audio/wav', body: audio[side] });
  }
  if (operation === 'POST /api/studio/files') {
    assert.equal(req.headers()['content-type'], 'application/octet-stream');
    assert.equal(req.headers()['content-disposition'], undefined);
    const key = randomUUID();
    assets.set(key, req.postDataBuffer());
    return reply({ id: key }, 201);
  }
  if (operation.startsWith('GET /api/studio/files/')) {
    const bytes = assets.get(url.pathname.split('/').at(-1));
    assert.ok(bytes);
    return route.fulfill({ contentType: 'application/octet-stream', body: bytes });
  }
  if (operation === 'PUT /api/studio/projects/' + id) {
    const data = req.postDataJSON();
    assert.equal(data.revision, saved.revision);
    assert.equal(data.creator, creator.id);
    assert.deepEqual(data.files.a1, [original]);
    assert.doesNotMatch(JSON.stringify(data), /approval|https?:|access_token|stream|distribution|rights/);
    const side = saved.revision === 7 ? 'A' : 'B';
    const index = side === 'A' ? 1 : 0;
    const key = data.project.sides[side][index].file;
    assert.ok(key && !(key in saved.files));
    const expected = structuredClone(saved.project);
    expected.sides[side][index].file = key;
    assert.deepEqual(data.project, expected);
    assert.deepEqual(data.files, { ...saved.files, [key]: data.files[key] });
    assert.equal(data.files[key].length, 1);
    assert.ok(audio[side].equals(assets.get(data.files[key][0])), 'Uploaded recording must match its side byte for byte');
    const result = { id, revision: saved.revision + 1, updated: Date.now() };
    saved = { ...data, ...result };
    return reply(result);
  }
  assert.fail('Unexpected request: ' + operation);
}

const browser = await automation[process.env.BROWSER ?? 'chromium'].launch();
try {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  await context.route('**/*', route => handle(route).catch(error => {
    errors.push(error);
    return route.abort();
  }));
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', error => errors.push(error));
  page.on('dialog', async dialog => {
    dialogs.push(dialog.message());
    if (!approvals.length) errors.push(new Error('Unexpected confirmation: ' + dialog.message()));
    if (approvals.shift()) await dialog.accept(); else await dialog.dismiss();
  });
  const el = key => page.locator('#ws-' + key);
  const click = async (key, ...answers) => {
    approvals = answers;
    await el(key).click();
    await page.waitForSelector('#ws-fields:enabled');
    if (errors.length) throw errors[0];
    assert.deepEqual(approvals, [], 'Missing confirmation for ' + key);
  };
  const choices = el('suno-tracks').locator('input[type=checkbox]');
  for (const [lang, width] of [['it', 375], ['fr', 375], ['es', 768], ['en', 1280]]) {
    await page.setViewportSize({ width, height: 900 });
    const path = lang === 'en' ? '/' : '/' + lang + '/';
    await page.goto(site.origin + path);
    await page.waitForSelector('#editor:enabled');
    await page.click('#workspace > summary');
    assert.ok(await el('suno').isHidden());
    await click('connect');
    await el('project').selectOption(id);
    await click('preview');
    assert.ok(await el('suno').evaluate(e => e.open));
    const link = el('suno-connect');
    assert.equal(await link.getAttribute('href'), '/api/studio/suno/connect?lang=' + lang);
    assert.equal(await link.getAttribute('target'), '_blank');
    assert.match(await link.getAttribute('rel'), /noopener/);
    assert.equal(await link.getAttribute('referrerpolicy'), 'strict-origin');
    const markdown = await page.request.get(site.origin + '/markdown' + path + 'index.md', { maxRedirects: 0 });
    assert.ok(markdown.ok());
    assert.ok((await markdown.text()).includes(await el('suno-guest').locator('p').innerText()));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  assert.ok(requests.every(op => !op.includes('/suno/')), 'Preview must not trigger Suno access');
  await click('suno-status');
  // Creating a local plan from library metadata is independent of audio import.
  await click('cancel');
  if (!await el('suno').evaluate(e => e.open)) await el('suno').locator('summary').click();
  await click('suno-library');
  assert.ok((await el('suno-songs').innerText()).includes(songs[0].title));
  assert.equal(await el('suno-songs').locator('b').count(), 0);
  await el('suno-title').fill('From my library');
  await el('suno-songs').locator('button[data-side=A]').first().click();
  await click('suno-more');
  assert.ok(await el('suno-more').isHidden());
  assert.equal(await el('suno-songs').locator('button[data-side=B]').count(), 2);
  await el('suno-songs').locator('button[data-side=B]').last().click();
  const order = await el('suno-order').innerText();
  assert.ok(order.includes('A1 · ' + songs[0].title) && order.includes('B1 · ' + songs[1].title));
  await click('suno-plan');
  assert.match(await el('review-title').innerText(), /From my library/);
  assert.ok(await el('save-plan').isVisible());
  assert.equal(downloads.length, 0);
  await click('cancel');
  await el('project').selectOption(id);
  await click('preview');
  assert.equal(await el('suno-format').inputValue(), 'wav');
  assert.equal(await choices.count(), 2);
  assert.equal(await choices.evaluateAll(items => items.every(item => item.checked)), true);
  const manual = el('tracks').locator('input[type=file]').first();
  await manual.setInputFiles({ name: 'manual.wav', mimeType: 'audio/wav', buffer: audio.A });
  assert.ok(await choices.first().isDisabled(), 'A manual selection takes precedence over a Suno match');
  await manual.setInputFiles([]);
  assert.ok(await choices.first().isEnabled());
  await click('suno-import', false);
  assert.equal(downloads.length, 0);
  await choices.nth(1).uncheck();
  await click('suno-import', true, false);
  assert.match(dialogs.at(-1), /Second sunrise/);
  assert.match(dialogs.at(-1), /1 .*credit/i);
  assert.equal(downloads.length, 1);
  assert.equal(saved.revision, 7);
  assert.equal(assets.size, 1);
  const declined = ticket;
  await choices.nth(0).check();
  await choices.nth(1).check();
  await click('suno-import', true, true);
  assert.equal(downloads.length, 4);
  assert.notEqual(downloads[2].approval, declined);
  assert.equal(saved.revision, 8);
  assert.equal(assets.size, 2);
  assert.match(await el('suno-feedback').innerText(), /no Suno download credits left/i);
  assert.equal(await choices.count(), 1);
  available = true;
  await choices.check();
  await click('suno-import', true);
  assert.equal(saved.revision, 9);
  assert.equal(assets.size, 3);
  assert.deepEqual(downloads.map(d => d.side), ['A', 'A', 'A', 'B', 'B']);
  assert.equal(downloads.filter(d => d.approval).length, 1);
  await click('suno-disconnect');
  assert.ok(await el('suno-connect').isVisible());
  assert.ok(await el('suno-library').isHidden());
  await click('preview');
  assert.equal(await el('tracks').locator('input').count(), 0);
  await click('open');
  assert.equal(await el('creator').inputValue(), creator.id);
  assert.equal(await page.inputValue('#title'), plan.title);
  assert.equal(await page.inputValue('#publisher'), plan.publisher);
  assert.equal(await page.inputValue('#pages textarea'), plan.design.pages[0].text);
  assert.equal(await page.inputValue('#distribution'), 'private');
  assert.ok(!await page.isChecked('#rights') && !await page.isChecked('#stream'));
  assert.equal(await page.locator('[data-side=A] li').count(), 2);
  assert.equal(await page.locator('[data-side=B] li').count(), 1);
  // The booklet is preserved, so exporting still requires a cover.
  assert.ok(await page.locator('#save').isDisabled());
  await page.click('#generate');
  await page.waitForSelector('#editor:enabled');
  assert.ok(await page.locator('#save').isEnabled());
  assert.deepEqual(errors, []);
  console.log('Studio Suno OK: four locales, explicit consent, partial import, quota retry, revision checks and reopening private audio (mock endpoints).');
} finally {
  await browser.close();
}
