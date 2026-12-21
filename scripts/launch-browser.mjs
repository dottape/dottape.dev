import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { createServer } from 'node:https';
import { once } from 'node:events';
import { resolve, extname } from 'node:path';
import { communityDB } from './helpers/community-db.mjs';
import worker from '../apps/docs/worker.mjs';
import { siteGateway } from '../apps/api/site.mjs';

const { chromium, webkit } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const live = process.argv.includes('--live');

const dir = resolve('apps/docs/dist');
const out = 'output/playwright/launch';
mkdirSync(out, { recursive:true });
const types = { '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.png':'image/png', '.html':'text/html' };

// Exercise the built UI and the real session endpoints without sending mail or writing to production.
async function localAccount() {
  const cleanups = [], codes = [];
  const {db, DB} = communityDB({after:fn=>cleanups.push(fn)});
  db.exec(readFileSync('apps/docs/community/usernames.sql','utf8'));
  const env = {
    DB, BETTER_AUTH_SECRET:crypto.randomUUID(), COMMUNITY_PILOT_RFC:'0006', COMMUNITY_BOARD:'openheard',
    LOGIN_MAIL:{ async sendLoginCode(_email,code) { codes.push(code); return true; } },
  };
  const temp = mkdtempSync(resolve(tmpdir(),'dottape-local-'));
  const key = resolve(temp,'key.pem'), cert = resolve(temp,'cert.pem');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-keyout',key,'-out',cert],{stdio:'ignore'});
  const server = createServer({key:readFileSync(key),cert:readFileSync(cert)}, async (req,res)=>{
    const url = new URL(req.url,env.COMMUNITY_ORIGIN);
    if (url.pathname.startsWith('/api/site/')) {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const response = await siteGateway(new Request(url, {method:req.method,
        headers:{...req.headers,'cf-connecting-ip':'192.0.2.18'},body:chunks.length ? Buffer.concat(chunks) : undefined}),{fetch:r=>worker.fetch(r,env)},env.COMMUNITY_ORIGIN);
      const headers = Object.fromEntries(response.headers);
      if (headers['set-cookie']) headers['set-cookie'] = response.headers.getSetCookie();
      res.writeHead(response.status,headers);
      return res.end(await response.text());
    }
    const filename = resolve(dir,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if (!filename.startsWith(dir+'/') || !types[extname(filename)]) return res.writeHead(404).end();
    try {
      const asset = readFileSync(filename);
      res.setHeader('Content-Type',types[extname(filename)]);
      res.end(asset);
    } catch { res.writeHead(404).end(); }
  });
  rmSync(temp,{recursive:true});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  env.COMMUNITY_ORIGIN = 'https://127.0.0.1:'+server.address().port;
  return {codes,db,origin:env.COMMUNITY_ORIGIN,close(){server.close();cleanups.forEach(fn=>fn());}};
}

for (const [engine,width,scheme] of [[chromium,1340,'light'],[webkit,375,'dark']]) {
  const browser = await engine.launch();
  const account = live ? null : await localAccount();
  const origin = account?.origin ?? 'https://dottape.dev';
  try {
    const page = await browser.newPage({ignoreHTTPSErrors:!live,viewport:{width,height:900},colorScheme:scheme,serviceWorkers:'block'});
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on('pageerror',err=>errors.push(err.message));
    if (!live) await page.route('**/*',route=>new URL(route.request().url()).origin===origin ? route.continue() : route.abort());
    const step = name => page.waitForSelector('#claim[data-step="'+name+'"]');
    const fits = async () => assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url());
    if (!live) {
      const link = 'a[href="https://www.producthunt.com/products/dottape"]';
      for (const [at, placement] of [
        ['2026-12-16T07:59:59Z', 'footer'],
        ['2026-12-16T08:00:00Z', '.hero'],
        ['2026-12-17T08:00:00Z', 'footer'],
      ]) {
        await page.clock.setFixedTime(new Date(at));
        for (const prefix of ['', 'it/', 'fr/', 'es/']) {
          await page.goto(origin+'/'+prefix);
          await page.locator(placement+' '+link).waitFor({state:'visible'});
          assert.equal(await page.locator(link+':visible').count(),1);
          await fits();
        }
      }
    }
    for (const prefix of ['', 'it/', 'fr/', 'es/']) {
      const response = await page.goto(origin+'/'+prefix+'ph/');
      assert.equal(response.status(),200);
      await step('choose');
      await fits();
      const badge = page.locator('a[href="https://www.producthunt.com/products/dottape"]');
      await badge.waitFor({state:'visible'});
      const box = await badge.boundingBox();
      assert(box.height >= 44 && box.x >= 0 && box.x + box.width <= page.viewportSize().width);
      assert((await badge.textContent()).includes('Product Hunt'));
      const frame = page.locator('#demo iframe[data-unstream]');
      assert.equal(new URL(await frame.getAttribute('src')).searchParams.get('lang'),prefix.slice(0,-1)||'en');
      await page.locator('.listen').click();
      assert(page.url().endsWith('#demo'));
      if (live) {
        const deck = page.frameLocator('#demo iframe');
        await deck.locator('#player.closed').waitFor({timeout:20000});
        assert.equal(await deck.locator('#play.down').count(),0);
        if (!prefix) {
          await page.screenshot({path:out+'/'+engine.name()+'.png',fullPage:true});
          await deck.locator('#play').click();
          await deck.locator('#play.down').waitFor();
          await deck.locator('#stop').click();
          await deck.locator('#play.down').waitFor({state:'hidden'});
        }
      }
      await page.locator('.jump').click();
      assert(page.url().endsWith('#claim'));
    }
    await page.goto(origin+'/it/ph/#claim?username=mixtape_42');
    await step('choose');
    assert.equal(await page.inputValue('#claim-username'),'mixtape_42');
    assert(page.url().endsWith('/it/ph/#claim'));
    await page.goto(origin+'/ph/#claim?username=bad%20name');
    await step('choose');
    assert.equal(await page.inputValue('#claim-username'),'');
    await page.goto(origin+'/it/');
    await step('choose');
    await page.locator('.hero a[href="#claim"]').click();
    assert(page.url().endsWith('/it/#claim'));
    await fits();
    if (!live) {
      const {codes,db} = account;
      await page.fill('#claim-username','@MiXtape_42');
      await page.click('#claim-next');
      await page.fill('#claim-email','listener@example.org');
      await page.click('#claim-send');
      await step('verify');
      assert.equal(codes.length,1);
      await page.fill('#claim-code',codes[0]);
      await page.click('#claim-verify');
      await step('confirm');
      assert.equal(db.prepare('SELECT count(*) n FROM community_usernames').get().n,0);
      await page.click('#claim-details summary');
      for (const r of ['listener','creator','developer','label']) await page.check('[name=roles][value='+r+']');
      await page.fill('#claim-contact-email','press@example.org');
      await page.fill('#claim-contact-url','https://example.org/music');
      await fits();
      await page.click('#claim-confirm');
      await step('claimed');
      await page.reload();
      await step('claimed');
      assert.equal(await page.textContent('#claim-handle'),'@mixtape_42');
      await page.click('#claim-details summary');
      assert.equal(await page.locator('[name=roles]:checked').count(),4);
      assert.equal(await page.inputValue('#claim-contact-email'),'press@example.org');
      await page.click('#claim-clear');
      await Promise.all([page.waitForResponse(r=>r.url().endsWith('/username/profile')&&r.ok()),page.click('#claim-save')]);
      await page.click('#claim-logout');
      await step('choose');
      await page.reload();
      await step('choose');
      assert.equal(await page.inputValue('#claim-contact-email'),'');
      assert.equal(db.prepare('SELECT roles FROM community_usernames').get().roles,'[]');
      assert.equal(db.prepare('SELECT contact_url FROM community_usernames').get().contact_url,'');
    }
    assert.deepEqual(errors,[]);
    console.log(engine.name(),width,'4 languages, cassette, claim',live?'read-only':'OTP, profile, clear and sign-out passed');
  } finally { await browser.close(); account?.close(); }
}
