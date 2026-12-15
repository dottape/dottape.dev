// Run with the same Playwright module as discoverability-browser.mjs. Use synthetic recordings only.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { encodeWav } from '../apps/studio/src/archive.ts';
import { checkModel, readRecord, sha } from './v02/model.mjs';
import { readArchive } from '../apps/docs/src/tape/archive.ts';
import { inspectPortable } from '../apps/docs/src/tape/portable-view.ts';
import { validateTape } from '../apps/docs/src/tape/manifest.ts';

const automation = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const studio = process.argv[2] ?? 'http://127.0.0.1:8795';
const docs = process.argv[3] ?? 'http://127.0.0.1:8793';
const engine = process.env.BROWSER ?? 'chromium';
const browser = await automation[engine].launch();
const wav = encodeWav({
  sampleRate: 44100, length: 88200, numberOfChannels: 2,
  getChannelData: () => Float32Array.from({ length: 88200 }, (_, i) => Math.sin(i / 16) * 0.02),
});
const song = name => ({ name: name + '.wav', mimeType: 'audio/wav', buffer: Buffer.from(wav) });
const mp3 = process.env.STUDIO_MP3 ? {
  name: 'One.mp3', mimeType: 'audio/mpeg',
  buffer: execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-f', 'wav', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-f', 'mp3', 'pipe:1'], {input:wav}),
} : undefined;
const failures = [];
try {
  const page = await browser.newPage({ acceptDownloads: true });
  page.setDefaultTimeout(9000);
  page.on('pageerror', error => failures.push(error.message));
  for (const [lang, width] of [['fr', 375], ['es', 768], ['en', 1280], ['it', 375]]) {
    await page.setViewportSize({ width, height: 900 });
    const path = lang === 'en' ? '/' : '/' + lang + '/';
    await page.goto(studio + path);
    await page.waitForSelector('#editor:enabled');
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), 'https://studio.dottape.dev' + path);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.SHOTS) await page.screenshot({path: process.env.SHOTS + lang + '.png',fullPage:true});
  }
  const unexpected = [];
  const monitor = request => {
    if (!request.url().startsWith('blob:')) unexpected.push(request.method() + ' ' + request.url());
  };
  page.on('request', monitor);
  const a = page.locator('[data-side=A]'), b = page.locator('[data-side=B]');
  const upload = (panel, data) => panel.locator('[type=file]').setInputFiles(data);
  const save = page.locator('#save');
  await page.fill('#title', 'Estate');
  await page.fill('#publisher', 'Mira');
  assert.equal(await page.textContent('#tape-title'), 'Estate');
  await upload(a, { name:'bad.wav', mimeType:'audio/wav', buffer:Buffer.from('bad') });
  await page.waitForSelector('#errors:not(:empty)');
  assert.ok(await save.isDisabled());
  await upload(a, [mp3 ?? song('One'), song('Two')]);
  await a.locator('li').nth(1).waitFor();
  assert.ok(await save.isDisabled());
  await a.locator('li').nth(1).getByTitle('Sposta su', {exact:true}).click();
  await a.locator('li').nth(1).getByTitle('Sposta sul lato B').click();
  await b.locator('li input').fill('Finale');
  await a.getByTitle('Ascolta').click();
  await a.locator('[aria-pressed=true]').waitFor();
  await a.getByTitle('Ferma').click();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  async function download() {
    const download = page.waitForEvent('download');
    await save.click();
    const file = await download;
    assert.equal(file.suggestedFilename(), 'Estate.tape');
    const data = await readFile(await file.path());
    const files = readArchive(data);
    const {manifest, signatureCount} = await validateTape(files);
    assert.equal(manifest.publisher, 'Mira');
    assert.equal(signatureCount, 0);
    return { data, manifest, audio: files.get('audio/A1.wav') };
  }
  const first = await download();
  assert.deepEqual(first.manifest.sides.map(s => s.items[0].title), ['Two', 'Finale']);
  assert.ok(first.manifest.sides[1].items[0].durationMs >= 1900);
  assert.equal(first.audio.readUInt16LE(22), 2);
  assert.equal(first.audio.readUInt32LE(24), 44100);
  await page.locator('summary').click();
  await page.selectOption('#quality', '22050');
  await page.selectOption('#length', '2700000');
  const second = await download();
  assert.deepEqual(second.manifest.sides.map(s => s.items[0].title), ['Two', 'Finale']);
  assert.equal(second.manifest.sideCapacityMs, 2700000);
  assert.equal(second.audio.readUInt16LE(22), 1);
  assert.equal(second.audio.readUInt32LE(24), 22050);
  // Compose once, then compare the complete design in both archive profiles.
  await page.click('#generate');
  await page.waitForSelector('#editor:enabled', { timeout: 30000 });
  assert.equal(await page.textContent('#image-error'), '');
  await page.waitForSelector('[data-role=cover] img:visible');
  const cover = page.locator('[data-role=cover]');
  const original = await cover.locator('img').getAttribute('src');
  await upload(cover, {name:'bad.png', mimeType:'image/png', buffer:Buffer.from('bad')});
  await page.waitForSelector('#image-error:not(:empty)');
  assert.equal(await cover.locator('img').getAttribute('src'), original);
  const png = {name:'panel.png', mimeType:'image/png', buffer:await readFile('examples/tidal-hours/art/cover.png')};
  const back = page.locator('[data-role=back]');
  await upload(back, png);
  await back.locator('.alt').waitFor();
  assert.ok(await save.isDisabled());
  await back.locator('.alt').fill('Retro personalizzato');
  await page.locator('[data-role=label-A] .face input').check();
  await page.click('#add-page');
  const pages = page.locator('.book-page');
  assert.ok(await save.isDisabled());
  const notes = 'Prima riga\n<em>Seconda riga</em>';
  await pages.first().locator('.page-title').fill('In viaggio');
  await pages.first().locator('textarea').fill(notes);
  await pages.first().locator('.kind').selectOption('lyrics');
  await pages.first().locator('.track').selectOption({index:1});
  await upload(pages.first(), png);
  await pages.first().locator('.alt').fill('Il mare');
  await page.click('#add-page');
  await pages.last().locator('.page-title').fill('Grazie');
  await pages.last().locator('textarea').fill('Alla band');
  await pages.last().locator('.kind').selectOption('thanks');
  await pages.last().locator('.up').click();
  await a.getByTitle('Sposta sul lato B').click();
  await b.locator('li').first().getByTitle('Sposta sul lato A').click();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (process.env.SHOTS) await page.locator('#design').screenshot({path:process.env.SHOTS + 'booklet.png'});
  const illustrated = await download();
  const design = illustrated.manifest.design;
  assert.equal(illustrated.manifest.profile, 'illustrated');
  assert.equal(design.images[design.back].alt, 'Retro personalizzato');
  assert.deepEqual(design.faceTypes, {A:'full', B:'label'});
  assert.equal(design.pages[0].kind, 'thanks');
  assert.deepEqual(design.pages[1].track, {side:'B',index:0});
  assert.equal(design.pages[1].text, notes);
  await page.waitForSelector('option[value="48000"]:enabled', { state:'attached' });
  await page.selectOption('#quality', '48000');
  const illustratedDownload = page.waitForEvent('download');
  await save.click();
  const alpha2 = await readFile(await (await illustratedDownload).path());
  const checkedDesign = await inspectPortable(readArchive(alpha2));
  assert.equal(checkedDesign.original.profile, 'portable-alpha2');
  assert.deepEqual(checkedDesign.original.editorial.design, design);
  assert.equal(checkedDesign.images.size, 6);
  if (process.env.STUDIO_ILLUSTRATED) await writeFile(process.env.STUDIO_ILLUSTRATED, alpha2);
  await b.getByTitle('Rimuovi').click();
  await upload(b, song('Replacement'));
  await b.locator('li').waitFor();
  assert.ok(await save.isDisabled(), 'A removed track must not silently relink to its replacement');
  await pages.last().locator('.track').selectOption('');
  assert.ok(await save.isEnabled());
  for (let i = 0; i < 2; i++) await pages.first().locator('.remove').click();
  for (const remove of await page.locator('.panels .remove-image').all()) await remove.click();
  await page.selectOption('#quality', '22050');
  for (const panel of [a,b]) await panel.getByTitle('Rimuovi').click();
  await page.waitForSelector('option[value="48000"]:enabled', { state:'attached' });
  await page.selectOption('#quality', '48000');
  for (const panel of [a,b]) {
    await upload(panel, song('Stereo'));
    await panel.locator('li').waitFor();
  }
  await a.getByTitle('Ascolta').click();
  await a.locator('[aria-pressed=true]').waitFor();
  await a.getByTitle('Ferma').click();
  const next = page.waitForEvent('download');
  await save.click();
  const experimental = await next;
  assert.equal(experimental.suggestedFilename(), 'Estate-opus-v0.2.tape');
  const bytes = await readFile(await experimental.path());
  if (process.env.STUDIO_EXPORT) await writeFile(process.env.STUDIO_EXPORT, bytes);
  const files = readArchive(bytes);
  const manifest = readRecord(files.get('manifest.json'), 'manifest.json');
  const proofs = readRecord(files.get('proofs.json'), 'proofs.json');
  assert.equal(manifest.profile, 'portable-alpha1');
  const assets = Object.fromEntries([...files].map(([key,data]) => [key, {digest:sha(data), frames:96000}]));
  const checked = checkModel(manifest, proofs, assets);
  assert.equal(checked.complete, false);
  assert.deepEqual(checked.simulatedUses,['local-play']);
  page.off('request', monitor);
  assert.deepEqual(unexpected, []);
  await page.goto(docs + '/it/playground/');
  await page.locator('#file').setInputFiles({ name:'Estate.tape', mimeType:'application/octet-stream', buffer:first.data });
  await page.waitForSelector('#profile:visible');
  assert.match(await page.textContent('#profile'), /v0.1 · self-contained/);
  const loadTape = async (data, expected) => {
    await page.locator('#file').setInputFiles({ name:'Local.tape', mimeType:'application/octet-stream', buffer:data });
    await page.waitForFunction(text => !document.querySelector('#report').hidden &&
      document.querySelector('#profile').textContent.includes(text), expected);
  };
  for (const [data, profile] of [[illustrated.data, 'illustrated'], [alpha2, 'portable-alpha2']]) {
    await loadTape(data, profile);
    await page.locator('#booklet').waitFor();
    assert.equal(await page.textContent('#book-page h3'), 'Grazie');
    await page.click('#next-page');
    assert.equal(await page.textContent('#book-page p'), notes);
    assert.equal(await page.locator('#book-page em').count(), 0);
    assert.match(await page.textContent('#book-page small'), /B01 · Two/);
    assert.equal(await page.getAttribute('#book-page img', 'alt'), 'Il mare');
  }
  await loadTape(bytes, 'portable-alpha1');
  assert.match(await page.textContent('#signatures'), /Incompleta/);
  assert.match(await page.textContent('#json'), /"version": "0.2"/);
  await page.click('#preview summary');
  await page.waitForSelector('#play:enabled');
  assert.ok(await page.locator('#reverse').isDisabled());
  await page.click('#play');
  await page.waitForFunction(() => Number(document.querySelector('#position').value) > 200);
  await page.click('#play');
  const corrupt = Buffer.from(bytes);
  corrupt[60] ^= 1;
  await page.locator('#file').setInputFiles({ name:'Damaged.tape', mimeType:'application/octet-stream', buffer:corrupt });
  await page.locator('#error:visible').waitFor();
  assert.ok(await page.locator('#report').isHidden());
  await loadTape(first.data, 'v0.1');
  await page.click('#preview summary');
  await page.waitForSelector('#play:enabled');
  assert.ok(await page.locator('#reverse').isEnabled());
  assert.deepEqual(failures, []);
  console.log(engine, mp3 ? 'WAV + MP3' : 'WAV', 'OK: four locales, mobile, audio preview, edit, stereo/mono/Opus export, illustrated WAV/Opus parity, no network during editing, Playground validation.');
} finally {
  await browser.close();
}
