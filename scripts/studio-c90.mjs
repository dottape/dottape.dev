// Optional full-size lab run. Keep the synthetic inputs and result off the web.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { readArchive } from '../apps/docs/src/tape/archive.ts';
import { readRecord } from './v02/model.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const masters = JSON.parse(readFileSync('output/c90/media/masters.json'));
const browser = await chromium.launch();
const dir = mkdtempSync(join(tmpdir(), 'studio-c90-'));
try {
  const page = await browser.newPage({ acceptDownloads:true });
  page.setDefaultTimeout(180000);
  await page.goto(new URL('/it/', process.env.STUDIO_URL ?? 'http://127.0.0.1:8795').href);
  await page.waitForSelector('#editor:enabled');
  await page.waitForSelector('#quality option[value="opus"]:enabled', { state:'attached' });
  await page.fill('#title', 'Tidal Hours');
  await page.fill('#publisher', 'Studio experiment');
  assert.equal(await page.inputValue('#quality'), 'opus');
  await page.selectOption('#length', '2700000');
  await page.route('**/*', route => route.abort());
  for (const side of ['A','B']) {
    const panel = page.locator('[data-side=' + side + ']');
    for (let i = 1; i <= 3; i++) {
      const id = side.toLowerCase() + i;
      const file = join(dir, id + '.wav');
      execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-i', 'output/c90/media/' + id + '.flac',
        '-bitexact', '-c:a', 'pcm_s16le', file]);
      await panel.locator('[type=file]').setInputFiles(file);
      await page.waitForFunction(() => !document.querySelector('#editor').disabled);
      assert.equal(await page.textContent('#errors'), '');
      assert.equal(await panel.locator('li').count(), i);
      console.log(id, await page.textContent('#size'), await panel.locator('.clock').textContent());
    }
    assert.match(await panel.locator('.clock').textContent(), /^00:00/);
  }
  assert.ok(await page.locator('#save').isEnabled());
  assert.ok(await page.locator('#compatibility').isVisible());
  const file = page.waitForEvent('download');
  await page.locator('#save').click();
  const result = join(dir, 'studio.tape');
  await (await file).saveAs(result);
  const files = readArchive(readFileSync(result));
  const { version, profile, editorial, representation } = readRecord(files.get('manifest.json'), 'manifest.json');
  assert.equal(version, '0.2');
  assert.equal(profile, 'portable-alpha1');
  assert.equal(representation.codec, 'opus');
  assert.ok(![...files.keys()].some(path => /\.wav$/i.test(path)));
  for (const {tracks} of editorial.sides) {
    assert.equal(tracks.reduce((total,t) => total + t.frames, 0), 2700 * 48000);
    for (const track of tracks) assert.equal(track.masterDigest, masters[track.recordingId]);
  }
  execFileSync(process.execPath, ['scripts/v02/tape.mjs', 'verify', result], { stdio:'inherit' });
  console.log('Six matching masters, 45 minutes each side, bytes', statSync(result).size);
} finally {
  await browser.close();
  rmSync(dir, {recursive:true, force:true});
}
