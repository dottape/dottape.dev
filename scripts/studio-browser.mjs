// Run with the same Playwright module as discoverability-browser.mjs. Use synthetic recordings only.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { encodeWav } from './helpers/wav.mjs';
import { checkModel, readRecord, sha } from './v02/model.mjs';
import { readArchive } from '../apps/docs/src/tape/archive.ts';
import { inspectPortable } from '../apps/docs/src/tape/portable-view.ts';

const automation = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const studio = process.argv[2] ?? process.env.STUDIO_URL ?? 'http://127.0.0.1:8795';
const standalone = ['127.0.0.1', 'localhost'].includes(new URL(studio).hostname) && process.env.PUBLIC_STUDIO_CLOUD !== '1';
const docs = process.argv[3] ?? process.env.LOCAL_DOCS ?? 'http://127.0.0.1:8793';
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
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00Z'));
  const feedback = page.locator('a[href="https://www.producthunt.com/products/dottape"]');
  const player = page.locator('#listen a');
  const distribution = page.locator('#distribution');
  const rights = page.locator('#rights');
  const stream = page.locator('#stream');
  page.setDefaultTimeout(9000);
  page.on('pageerror', error => failures.push(error.message));
  if (standalone) page.on('request', request => {
    if (/^\/(?:api\/studio|account|mcp-auth|mcp)(?:\/|$)/.test(new URL(request.url()).pathname))
      failures.push('Standalone Studio contacted a hosted endpoint');
  });
  for (const [lang, width] of [['fr', 375], ['es', 768], ['en', 1280], ['it', 375]]) {
    await page.setViewportSize({ width, height: 900 });
    const path = lang === 'en' ? '/' : '/' + lang + '/';
    await page.goto(studio + path);
    await page.waitForSelector('#editor:enabled');
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), 'https://studio.dottape.dev' + path);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const markdown = await page.request.get(studio + '/markdown' + path + 'index.md');
    assert.ok(markdown.ok());
    assert.match(await markdown.text(), /DotTape v0\.2 · Opus \/ FLAC/);
    if (standalone) {
      assert.equal(await page.locator('#ws-guest, #ws-library, #ws-save-plan, #ws-suno, .ws-mcp').count(), 0);
      assert.doesNotMatch(await markdown.text(), /Suno|api\.dottape\.dev\/mcp/);
      assert.equal(await page.locator('#ws-import').count(), 1);
    }
    const playerUrl = 'https://unstream.app' + (lang === 'en' ? '/?lang=en' : path);
    assert.ok(await player.isHidden());
    assert.equal(await player.getAttribute('href'), playerUrl);
    assert.equal(await player.getAttribute('target'), '_blank');
    assert.equal(await player.getAttribute('rel'), 'noopener noreferrer');
    assert.ok((await markdown.text()).includes('](' + playerUrl + ')'));
    assert.ok((await markdown.text()).includes(await page.textContent('#listen-steps')));
    assert.equal(await distribution.inputValue(), 'private');
    assert.ok(await rights.isHidden() && !await rights.isChecked() && !await stream.isChecked());
    await distribution.selectOption('download');
    assert.ok(await rights.isVisible() && await stream.isDisabled());
    assert.ok((await markdown.text()).includes(await page.textContent('#distribution-hint')));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await distribution.selectOption('private');
    assert.doesNotMatch(await page.locator('main').innerText(), /v0\.1/);
    if (process.env.SHOTS) await page.screenshot({path: process.env.SHOTS + lang + '.png',fullPage:true});
    if (standalone && lang === 'fr') {
      const plan = { title: 'Local', publisher: '', format: 'C30', sides: {
        A: [{ title: 'A', sunoId: '12345678-9abc-4def-b012-3456789abcde' }], B: [{ title: 'B' }],
      } };
      await page.click('#workspace summary');
      await page.setInputFiles('#ws-plan', { name: 'plan.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(plan)) });
      await page.waitForSelector('#ws-review');
      assert.doesNotMatch(await page.innerText('#workspace'), /Suno|MCP/);
      for (const input of await page.locator('#ws-tracks input').all()) await input.setInputFiles(song('Local'));
      await page.click('#ws-open');
      await page.waitForSelector('#ws-review', { state: 'hidden' });
      assert.equal(await page.inputValue('#title'), plan.title);
    }
  }
  const opus = await page.locator('#quality option[value=opus]').isEnabled();
  const preferred = opus ? 'opus' : 'flac';
  assert.deepEqual(await page.locator('#quality option').evaluateAll(options => options.map(o => o.value).sort()), ['flac','opus']);
  assert.equal(await page.inputValue('#quality'), preferred);
  const unexpected = [];
  const monitor = request => {
    // Installed Chrome may refresh its own icon while the tab plays audio.
    if (request.resourceType() === 'other' && request.method() === 'GET' &&
        request.url() === studio + '/favicon.svg') return;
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
  async function download(codec, profile, uses = ['local-play']) {
    await page.waitForSelector('#editor:enabled');
    assert.equal(await page.inputValue('#quality'), codec);
    assert.equal(await page.textContent('#output-mode'), (codec === 'opus' ? 'Opus' : 'FLAC') + ' v0.2 · ' + profile);
    const download = page.waitForEvent('download');
    await save.click();
    const file = await download;
    assert.ok(await player.isVisible());
    assert.equal(file.suggestedFilename(), 'Estate-' + (uses.includes('download') ? 'publishing-' : '') + codec + '-v0.2.tape');
    const data = await readFile(await file.path());
    const files = readArchive(data);
    assert.ok(![...files.keys()].some(path => /\.wav$/i.test(path)));
    const { original, images } = await inspectPortable(files);
    assert.equal(original.version, '0.2');
    assert.equal(original.profile, profile);
    assert.equal(original.representation.codec, codec);
    assert.equal(original.editorial.parties[0].name, 'Mira');
    for (const side of original.editorial.sides) {
      for (const track of side.tracks) assert.deepEqual(track.credits[0].uses, uses);
    }
    // When FFmpeg is available, check the decoded frame counts and lossless masters independently.
    if (mp3) {
      const assets = Object.fromEntries([...files].map(([key,bytes]) => {
        if (!key.startsWith('audio/')) return [key, {digest:sha(bytes)}];
        const pcm = execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-i', 'pipe:0', '-f', 's16le', 'pipe:1'], {input:bytes});
        return [key, {digest:sha(bytes), frames:pcm.length / 4, pcm:sha(pcm)}];
      }));
      const checked = checkModel(original, readRecord(files.get('proofs.json'), 'proofs.json'), assets);
      assert.equal(checked.complete, false);
      assert.deepEqual(checked.simulatedUses.toSorted(), uses.toSorted());
    }
    return { data, editorial:original.editorial, edition: original.representation.editionDigest, images, codec };
  }
  assert.equal(await feedback.count(), 0);
  const first = await download(preferred, 'portable-alpha1');
  assert.match(await player.innerText(), /Ascolta su Unstream/i);
  assert.ok(await feedback.isVisible());
  assert.match(await feedback.innerText(), /Raccontacelo su Product Hunt/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(first.editorial.sides.map(s => s.tracks[0].title), ['Two', 'Finale']);
  assert.ok(first.editorial.sides[1].tracks[0].frames >= 1900 * 48);
  await page.selectOption('#length', '2700000');
  assert.ok(await player.isHidden());
  assert.equal(await feedback.count(), 0);
  if (opus) await page.selectOption('#quality', 'flac');
  const second = await download('flac', 'portable-alpha1');
  assert.equal(await feedback.count(), 0);
  assert.deepEqual(second.editorial.sides, first.editorial.sides);
  assert.equal(second.editorial.sideCapacitySeconds, 2700);
  // Compose once, then compare the complete design in both encodings.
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
  assert.ok(await page.locator('#design-portable').isVisible());
  const illustrated = await download('flac', 'portable-alpha2');
  const design = illustrated.editorial.design;
  assert.equal(illustrated.images.size, 6);
  assert.equal(design.images[design.back].alt, 'Retro personalizzato');
  assert.deepEqual(design.faceTypes, {A:'full', B:'label'});
  assert.equal(design.pages[0].kind, 'thanks');
  assert.deepEqual(design.pages[1].track, {side:'B',index:0});
  assert.equal(design.pages[1].text, notes);
  const editions = [illustrated];
  await distribution.selectOption('download');
  assert.ok(await save.isDisabled() && await player.isHidden());
  await rights.check();
  const downloadable = await download('flac', 'portable-alpha2', ['local-play', 'download']);
  const streaming = ['local-play', 'download', 'stream'];
  await stream.check();
  const release = await download('flac', 'portable-alpha2', streaming);
  assert.notEqual(release.edition, downloadable.edition);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (process.env.SHOTS) await page.locator('.publishing').screenshot({path:process.env.SHOTS + 'publishing.png'});
  if (opus) {
    // Simulate encoder loss during conversion. The previous draft must still be usable.
    await page.evaluate(() => {
      window.savedEncoder = window.AudioEncoder;
      window.AudioEncoder = undefined;
    });
    await page.selectOption('#quality', 'opus');
    await page.waitForSelector('#errors:not(:empty)');
    await page.evaluate(() => { window.AudioEncoder = window.savedEncoder; });
    const recovered = await download('flac', 'portable-alpha2', streaming);
    assert.equal(recovered.edition, release.edition);
    await page.selectOption('#quality', 'opus');
    const compact = await download('opus', 'portable-alpha2', streaming);
    assert.deepEqual(compact.editorial.design, design);
    assert.equal(compact.edition, release.edition);
    assert.equal(compact.images.size, 6);
    editions.push(compact);
  }
  if (process.env.STUDIO_ILLUSTRATED) await writeFile(process.env.STUDIO_ILLUSTRATED, editions.at(-1).data);
  const cleared = async () => {
    assert.ok(!await rights.isChecked() && !await stream.isChecked() && await stream.isDisabled());
    assert.ok(await save.isDisabled() && await player.isHidden());
    await rights.check();
    await stream.check();
  };
  await rights.uncheck();
  await cleared();
  await pages.first().locator('.page-title').fill('Nuovi crediti');
  await cleared();
  await page.fill('#publisher', 'Nuovo nome');
  await cleared();
  await page.fill('#publisher', 'Mira');
  await cleared();
  await a.locator('li input').fill('Nuovo titolo');
  await cleared();
  await b.getByTitle('Rimuovi').click();
  await cleared();
  await distribution.selectOption('private');
  assert.ok(!await rights.isChecked() && !await stream.isChecked());
  await upload(b, song('Replacement'));
  await b.locator('li').waitFor();
  assert.ok(await save.isDisabled(), 'A removed track must not silently relink to its replacement');
  await pages.last().locator('.track').selectOption('');
  assert.ok(await save.isEnabled());
  for (let i = 0; i < 2; i++) await pages.first().locator('.remove').click();
  for (const remove of await page.locator('.panels .remove-image').all()) await remove.click();
  for (const panel of [a,b]) await panel.getByTitle('Rimuovi').click();
  for (const panel of [a,b]) {
    await upload(panel, song('Stereo'));
    await panel.locator('li').waitFor();
  }
  await a.getByTitle('Ascolta').click();
  await a.locator('[aria-pressed=true]').waitFor();
  await a.getByTitle('Ferma').click();
  const { data:bytes, editorial } = await download(preferred, 'portable-alpha1');
  for (const side of editorial.sides) assert.equal(side.tracks[0].frames, 96000);
  if (process.env.STUDIO_EXPORT) await writeFile(process.env.STUDIO_EXPORT, bytes);
  page.off('request', monitor);
  assert.deepEqual(unexpected, []);
  await page.goto(docs + '/it/playground/');
  const loadTape = async (data, profile, codec) => {
    await page.locator('#file').setInputFiles({ name:'Local.tape', mimeType:'application/octet-stream', buffer:data });
    await page.waitForFunction(([profile, codec]) => !document.querySelector('#report').hidden &&
      document.querySelector('#profile').textContent.includes(profile) &&
      document.querySelector('#audio').textContent.includes(codec), [profile, codec.toUpperCase()]);
  };
  for (const {data, codec} of editions) {
    await loadTape(data, 'portable-alpha2', codec);
    await page.locator('#booklet').waitFor();
    assert.equal(await page.textContent('#book-page h3'), 'Grazie');
    await page.click('#next-page');
    assert.equal(await page.textContent('#book-page p'), notes);
    assert.equal(await page.locator('#book-page em').count(), 0);
    assert.match(await page.textContent('#book-page small'), /B01 · Two/);
    assert.equal(await page.getAttribute('#book-page img', 'alt'), 'Il mare');
  }
  await loadTape(bytes, 'portable-alpha1', preferred);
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
  // A browser without an Opus encoder must still export a signed portable tape.
  await page.clock.setFixedTime(new Date('2026-12-17T08:00:00Z'));
  await page.addInitScript(() => Object.defineProperty(window, 'AudioEncoder', { value:undefined }));
  await page.goto(studio + '/it/');
  await page.waitForSelector('#editor:enabled');
  assert.equal(await page.inputValue('#quality'), 'flac');
  assert.ok(await page.locator('#quality option[value=opus]').isDisabled());
  assert.ok(await page.locator('#unavailable').isVisible());
  await page.fill('#title', 'Estate');
  await page.fill('#publisher', 'Mira');
  for (const panel of [a,b]) {
    await upload(panel, song('Fallback'));
    await panel.locator('li').waitFor();
  }
  await download('flac', 'portable-alpha1');
  assert.equal(await feedback.count(), 0);
  // Missing signing support must never downgrade a tape to an unsigned format.
  await page.addInitScript(() => Object.defineProperty(crypto.subtle, 'generateKey', {
    value: async () => { throw new Error('Unsupported key'); },
  }));
  await page.goto(studio + '/it/');
  await page.waitForSelector('#unavailable:visible');
  assert.match(await page.textContent('#unavailable'), /Ed25519/);
  assert.ok(await save.isDisabled());
  assert.deepEqual(failures, []);
  console.log(engine, mp3 ? 'WAV + MP3' : 'WAV', 'OK: four locales, mobile, audio preview, edit, portable alpha1/alpha2,',
    opus ? 'Opus/FLAC parity,' : 'FLAC only,', 'FLAC fallback, no network during editing, Playground validation.');
} finally {
  await browser.close();
}
