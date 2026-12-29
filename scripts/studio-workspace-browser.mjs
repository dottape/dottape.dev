// Run against the local Studio Worker. Synthetic recordings and mocked private endpoints only.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { encodeWav } from './helpers/wav.mjs';

const automation = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const studio = process.argv[2] ?? process.env.STUDIO_URL ?? 'http://127.0.0.1:8795';
assert.ok(['localhost','127.0.0.1'].includes(new URL(studio).hostname));
const browser = await automation[process.env.BROWSER ?? 'chromium'].launch({ channel: process.env.BROWSER_CHANNEL });
const wav = Buffer.from(encodeWav({
  sampleRate: 48000, length: 48000, numberOfChannels: 2, getChannelData: () => new Float32Array(48000),
}));
const draft = { title: 'Field notes', format: 'C30', publisher: 'Original label',
  sides: { A: [{ title: 'Morning', seconds: 126, sunoId: randomUUID() }], B: [{ title: 'Evening', seconds: 165 }] },
  design: { pages: [{ title: 'Notes', text: 'First\nLast', kind: 'notes', track: { side: 'B', index: 0 } }] } };
const plan = value => ({ name: 'local.json', mimeType:'application/json', buffer: Buffer.from(JSON.stringify(value)) });
const calls = [], errors = [], dialogs = [];
let loggedIn = false, accept = true, conflict = false, quota = false, missing = false;
let session = randomUUID();
let creator, saved;
const assets = new Map();
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  const el = key => page.locator('#ws-' + key);
  const idle = () => page.waitForSelector('#ws-fields:enabled');
  const click = async key => { await el(key).click(); await idle(); };
  const noOverflow = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  page.on('pageerror', e => errors.push(e.message));
  await page.context().route('https://account.dottape.dev/**', route => {
    errors.push('Studio contacted account settings without a click');
    return route.abort();
  });
  await page.context().route(/^https?:\/\/(?:[^/]+\.)?suno\.(?:com|ai)\//i, route => {
    errors.push('Studio tried to contact Suno');
    return route.abort();
  });
  page.on('dialog', async dialog => {
    dialogs.push(dialog.message());
    if (accept) await dialog.accept(); else await dialog.dismiss();
  });
  await page.route('**/account/logout', async route => {
    calls.push(route.request().method() + ' logout');
    loggedIn = false;
    await route.fulfill({ json: { ok: true } });
  });
  await page.route('**/api/studio/**', async route => {
    const req = route.request();
    const [path,id] = new URL(req.url()).pathname.slice('/api/studio/'.length).split('/');
    const op = req.method() + ' ' + path;
    calls.push(op);
    const reply = (json, status = 200) => route.fulfill({ json, status });
    if (!loggedIn) return reply({}, 401);
    if (op === 'GET workspace') return reply({ session, creators: creator ? [creator] : [], projects: saved ? [saved] : [] });
    if (req.headers()['x-studio-session'] !== session) {
      errors.push('Missing workspace session marker on ' + op);
      return reply({}, 401);
    }
    if (op === 'POST files') {
      if (quota) return reply({}, 413);
      assert.equal(req.headers()['content-type'], 'application/octet-stream');
      assert.ok(!req.headers()['content-disposition']);
      const key = randomUUID();
      const bytes = req.postDataBuffer();
      assert.ok(bytes.length > 0 && bytes.length <= 32 * 1024 ** 2);
      assets.set(key, bytes);
      return reply({ id: key }, 201);
    }
    if (op === 'GET files') {
      if (missing) return reply({}, 404);
      return route.fulfill({ contentType: 'application/octet-stream', body: assets.get(id) });
    }
    if (op === 'GET projects') return reply(saved);
    const data = req.postDataJSON();
    if (op === 'POST creators' || op === 'PUT creators') {
      if (id) assert.equal(data.revision, creator.revision);
      creator = { ...data, id: id ?? randomUUID(), revision: (data.revision ?? 0) + 1 };
      return reply({ id: creator.id, revision: creator.revision });
    }
    if (op === 'PATCH projects') {
      assert.equal(id,saved.id);
      assert.deepEqual(Object.keys(data).sort(),['creator','revision']);
      assert.equal(data.revision,saved.revision);
      const result = { id, revision: saved.revision+1, updated: Date.now() };
      saved = { ...saved, ...data, ...result };
      return reply(result);
    }
    if (op === 'POST projects' || op === 'PUT projects') {
      if (id) assert.equal(data.revision, saved.revision);
      if (conflict) return reply({}, 409);
      const result = { id: id ?? randomUUID(), revision: (data.revision ?? 0) + 1, updated: Date.now() };
      saved = { ...data, ...result, title: data.project.title, format: data.project.format };
      return reply(result);
    }
    if (op === 'DELETE projects') {
      assert.equal(data.revision, saved.revision);
      saved = undefined;
      return reply({ id });
    }
    if (op === 'DELETE creators') {
      assert.equal(data.revision, creator.revision);
      creator = undefined;
      return reply({ id });
    }
    errors.push(op);
    return reply({}, 500);
  });
  for (const [lang, width] of [['fr',375],['es',768],['en',1280],['it',375]]) {
    await page.setViewportSize({ width, height: 900 });
    const path = lang === 'en' ? '/' : '/' + lang + '/';
    await page.goto(studio + path);
    await page.waitForSelector('#editor:enabled');
    assert.ok(!await page.locator('#workspace').evaluate(e => e.open));
    await page.click('#workspace > summary');
    await idle();
    await page.click('.ws-mcp summary');
    const markdown = await (await page.request.get(studio + '/markdown' + path + 'index.md')).text();
    assert.equal(await page.locator('[id^="ws-suno"], a[href*="/api/studio/suno/"]').count(), 0);
    assert.doesNotMatch(markdown, /api\/studio\/suno\/|api\.suno\.com/);
    assert.match(markdown, /https:\/\/api\.dottape\.dev\/mcp/);
    assert.ok(markdown.includes(await page.textContent('.ws-mcp p')));
    assert.equal(await page.locator('#ws-guest a').getAttribute('target'), '_blank');
    assert.equal(await page.locator('#ws-guest a').getAttribute('href'), '/account/login?lang=' + lang);
    assert.equal(await page.locator('.ws-mcp a').getAttribute('href'), '/mcp-auth/connections?lang=' + lang);
    const settings = page.locator('#ws-session a');
    assert.equal(await settings.count(), 2);
    assert.ok(await settings.first().isHidden());
    assert.ok(markdown.includes(await page.textContent('#ws-session p')));
    for (const [index, path] of ['/links', '/organizations'].entries()) {
      const link = settings.nth(index);
      const url = 'https://account.dottape.dev' + path;
      assert.equal(await link.getAttribute('href'), url);
      assert.equal(await link.getAttribute('target'), '_blank');
      assert.equal(await link.getAttribute('rel'), 'noopener noreferrer');
      assert.ok(markdown.includes('[' + (await link.textContent()).replace(/ ↗$/, '') + '](' + url + ')'));
    }
    await noOverflow();
    if (process.env.SHOTS) await page.locator('#workspace').screenshot({path:process.env.SHOTS + 'workspace-' + lang + '.png'});
  }
  for (const invalid of [{...draft, stream:true}, {...draft, sides:{ ...draft.sides, A:[{ title:'No', seconds:901 }] }}]) {
    await el('plan').setInputFiles(plan(invalid));
    await el('error').waitFor();
    assert.ok(await el('review').isHidden());
  }
  await el('plan').setInputFiles(plan(draft));
  await el('review').waitFor();
  assert.match(await el('tracks').innerText(), /Morning · 2:06/);
  assert.ok(await el('open').isDisabled());
  await noOverflow();
  for (const file of await el('tracks').locator('input').all())
    await file.setInputFiles({ name: 'private-original.wav', mimeType: 'audio/wav', buffer: wav });
  await click('open');
  assert.equal(await page.inputValue('#title'), draft.title);
  assert.equal(await page.inputValue('#publisher'), draft.publisher);
  assert.equal(await page.inputValue('#pages textarea'), 'First\nLast');
  assert.deepEqual(calls, [], 'Importing and matching local plans never contacts a private endpoint');
  await click('connect');
  assert.ok(await el('error').isVisible());
  loggedIn = true;
  await click('connect');
  assert.ok(await page.locator('#ws-session a').first().isVisible());
  await noOverflow();
  assert.ok(await el('update').isHidden());
  await el('plan').setInputFiles(plan(draft));
  await el('save-plan').waitFor();
  accept = true;
  await click('save-plan');
  assert.deepEqual(saved.project, draft);
  assert.deepEqual(saved.files, {});
  assert.equal(assets.size, 0);
  assert.ok(await el('save-plan').isHidden());
  await click('preview');
  assert.equal(await el('tracks').locator('input[type=file]').count(), 2);
  assert.ok(await el('open').isDisabled());
  await page.click('#ws-profile > summary');
  await el('name').fill('Mira');
  await el('kind').selectOption('creator');
  await el('bio').fill('Two sides');
  await click('create');
  assert.equal(await el('creator').inputValue(), creator.id);
  accept = false;
  await click('link');
  assert.equal(saved.creator,null);
  accept = true;
  await click('link');
  assert.equal(saved.creator,creator.id);
  assert.deepEqual(saved.project,draft);
  assert.equal(assets.size,0);
  await click('refresh');
  assert.match(await el('linked').innerText(),/Mira/);
  await el('creator').selectOption('');
  await click('link');
  assert.equal(saved.creator,null);
  await el('creator').selectOption(creator.id);
  await click('cancel');
  await click('delete');
  assert.equal(saved, undefined);
  assert.equal(await page.inputValue('#publisher'), draft.publisher);
  await click('credit');
  assert.equal(await page.inputValue('#publisher'), 'Mira');
  await el('name').fill('New name');
  await click('edit');
  assert.equal(await page.inputValue('#publisher'), 'Mira');
  await page.click('#generate');
  await page.waitForSelector('#editor:enabled', { timeout: 30000 });
  await page.selectOption('#distribution','download');
  await page.check('#rights');
  await page.check('#stream');
  await noOverflow();
  if (process.env.SHOTS) await page.locator('#workspace').screenshot({path:process.env.SHOTS+'workspace-auth.png'});
  accept = false;
  await click('save');
  assert.equal(assets.size, 0);
  assert.match(dialogs.at(-1), /originali/);
  accept = true;
  quota = true;
  await click('save');
  assert.match(await el('error').innerText(), /Limite/);
  quota = false;
  await click('save');
  assert.equal(saved.creator, creator.id);
  assert.ok(await el('update').isVisible());
  assert.equal(saved.project.publisher, 'Mira');
  assert.equal(saved.project.sides.A[0].seconds, 1);
  assert.equal(saved.project.sides.A[0].sunoId, draft.sides.A[0].sunoId);
  assert.deepEqual(saved.project.design.pages[0].track, { side: 'B', index: 0 });
  assert.doesNotMatch(JSON.stringify(saved), /private-original|stream|rights|distribution|privateKey/);
  assert.deepEqual(assets.get(saved.files.a1[0]), wav);
  assert.ok(saved.files.cover.length);
  const firstFiles = saved.files;
  const beforeEdit = assets.size;
  await page.fill('#title','Revised title');
  conflict = true;
  await click('update');
  assert.match(await el('error').innerText(), /versione salvata/);
  assert.equal(await page.inputValue('#title'), 'Revised title');
  assert.equal(saved.project.title, draft.title);
  conflict = false;
  await click('update');
  assert.equal(saved.revision, 2);
  assert.match(dialogs.at(-1), /Sostituire questo progetto/);
  assert.equal(saved.project.title, 'Revised title');
  assert.equal(assets.size, beforeEdit, 'Retrying a metadata-only save should not upload any originals');
  assert.deepEqual(saved.files, firstFiles);
  // Reassemble a server-side multipart recording before handing it to the decoder.
  const first = randomUUID(), last = randomUUID();
  assets.set(first, wav.subarray(0, 1000));
  assets.set(last, wav.subarray(1000));
  saved.files.a1 = [first, last];
  await page.fill('#title','Unsaved');
  await page.check('#rights');
  await page.check('#stream');
  await click('preview');
  assert.equal(await el('tracks').locator('input').count(), 0);
  accept = false;
  await click('open');
  assert.equal(await page.inputValue('#title'), 'Unsaved');
  accept = true;
  missing = true;
  await click('open');
  assert.ok(await el('error').isVisible());
  assert.equal(await page.inputValue('#title'), 'Unsaved');
  missing = false;
  await click('open');
  assert.equal(await page.inputValue('#title'), 'Revised title');
  assert.equal(await page.inputValue('#distribution'), 'private');
  assert.ok(!await page.isChecked('#rights') && !await page.isChecked('#stream'));
  assert.ok(await page.locator('#save').isEnabled());
  assert.equal(await page.inputValue('#pages textarea'), 'First\nLast');
  assert.match(await page.locator('#pages .track option:checked').innerText(), /B1/);
  assert.ok(await page.locator('[data-role=cover] img').isVisible());
  const reopened = assets.size;
  await page.fill('[data-role=cover] .alt', 'New description');
  await page.locator('[data-side=A]').getByTitle('Sposta sul lato B').click();
  await page.locator('[data-side=B] li').first().getByTitle('Sposta sul lato A').click();
  await click('update');
  assert.equal(assets.size, reopened, 'Reopening, reordering and changing descriptions reuse all parts');
  assert.deepEqual(saved.files.b1, [first,last]);
  assert.equal(saved.project.sides.B[0].sunoId, draft.sides.A[0].sunoId);
  assert.deepEqual(saved.files.a1, firstFiles.b1);
  assert.deepEqual(saved.files.cover, firstFiles.cover);
  assert.deepEqual(saved.project.design.pages[0].track, { side:'A', index:0 });
  await page.locator('[data-role=cover] input[type=file]').setInputFiles('examples/tidal-hours/art/cover.png');
  await page.waitForSelector('#editor:enabled');
  await page.fill('[data-role=cover] .alt', 'Replacement');
  await click('update');
  assert.equal(assets.size, reopened + 1, 'Only the changed cover uploads');
  assert.notDeepEqual(saved.files.cover, firstFiles.cover);
  const oldParts = new Set(Object.values(saved.files).flat());
  await click('save');
  assert.ok(Object.values(saved.files).flat().every(id => !oldParts.has(id)), 'New copies never inherit file IDs');
  await click('preview');
  session = randomUUID();
  await click('refresh');
  assert.ok(await el('update').isHidden() && await el('review').isHidden());
  assert.equal(await el('creator').inputValue(), '');
  await el('project').selectOption(saved.id);
  await el('creator').selectOption(creator.id);
  accept = false;
  await click('delete');
  assert.ok(saved);
  accept = true;
  await click('delete');
  assert.ok(!saved);
  assert.ok(await el('update').isHidden());
  await click('remove');
  assert.ok(!creator);
  const beforeSwitch = assets.size;
  session = randomUUID();
  await click('save');
  assert.equal(assets.size, beforeSwitch, 'A changed browser session stops the upload before its first part');
  assert.ok(await el('library').isHidden());
  await click('connect');
  await click('logout');
  assert.ok(await page.locator('#ws-session a').first().isHidden());
  assert.ok(await el('library').isHidden());
  assert.equal(await page.inputValue('#title'), 'Revised title');
  assert.ok(calls.includes('POST logout'));
  if (process.env.STUDIO_LARGE) {
    // One full 32 MiB part followed by a 44-byte tail, from a canonical PCM WAV.
    const large = Buffer.alloc(32 * 1024 ** 2 + 44);
    wav.copy(large, 0, 0, 44);
    large.writeUInt32LE(large.length - 8, 4);
    large.writeUInt32LE(large.length - 44, 40);
    loggedIn = true;
    await click('connect');
    await page.locator('[data-side=A] input[type=file]').setInputFiles({
      name: 'Large.wav', mimeType:'audio/wav', buffer: large,
    });
    await page.locator('[data-side=A] li').nth(1).waitFor({ timeout: 60000 });
    await click('save');
    assert.deepEqual(saved.files.a2.map(id => assets.get(id).length), [32 * 1024 ** 2, 44]);
    const sent = calls.filter(op => op === 'POST files').length;
    quota = true;
    await page.fill('#title', 'Metadata only');
    await click('update');
    assert.equal(saved.project.title, 'Metadata only');
    assert.equal(calls.filter(op => op === 'POST files').length, sent);
  }
  assert.ok(!calls.some(operation => operation.endsWith(' suno')), 'Private drafts never initiate Suno requests');
  assert.deepEqual(errors, []);
  console.log('Studio workspace OK: four locales, local plans, private track references, no automatic requests, creator credits, private file roundtrip, part reuse, quota, session changes, cancellation, stale saves, deletion and logout (mock API).');
} finally { await browser.close(); }
