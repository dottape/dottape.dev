// Run after the static build. Local checks use a loopback HTTPS server and
// in-memory databases. --live only opens anonymous pages, never emails users.
import { createServer } from 'node:https';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { communityDB } from './helpers/community-db.mjs';
import worker from '../apps/docs/worker.mjs';
import { siteGateway } from '../apps/api/site.mjs';

const {chromium,webkit} = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const live = process.argv.includes('--live');
let origin = 'https://dottape.dev';
for (const engine of [chromium,webkit]) {
  const b = await engine.launch();
  const cleanup = [], t={after:cb=>cleanup.push(cb)};
  let server;
  try {
    const mobile=engine===webkit;
    const context=await b.newContext({ignoreHTTPSErrors:!live,viewport:{width:mobile?360:1180,height:840},colorScheme:mobile?'dark':'light',serviceWorkers:'block'});
    const {DB}=communityDB(t), {db,DB:REGISTRY}=communityDB(t);
    for(const sql of ['catalog','applications']) db.exec(readFileSync('scripts/federation/'+sql+'.sql','utf8'));
    let code;
    const env={DB,REGISTRY,COMMUNITY_PILOT_RFC:'0006',NODE_INTAKE:'on',BETTER_AUTH_SECRET:crypto.randomUUID(),
      MODERATOR_EMAIL:'reviewer@example.test',NODE_LIMIT:{limit:()=>({success:true})},
      MAIL_FROM:'sender@example.test',MAILER:{send:msg=>{code=msg.text.match(/\d{6}/)[0];}},
      NODE_VERIFIER:{fetch:async()=>Response.json({ok:true,pricing:{revision:1,model:'free'}})},
      ASSETS:{fetch:async request=>{
        const path=new URL(request.url).pathname;
        const type=path.endsWith('.css')?'text/css':path.endsWith('.js')?'application/javascript':path.endsWith('.svg')?'image/svg+xml':'text/html';
        const root=resolve('apps/docs/dist');
        const asset=resolve(root,'.'+path+(path.endsWith('/')?'index.html':''));
        if(!asset.startsWith(root+sep)) return new Response(null,{status:404});
        return new Response(readFileSync(asset),{headers:{'Content-Type':type}});
      }},
    };
    const errors=[];
    if (!live) {
      // WebKit does not store Set-Cookie on intercepted replies. Exercise a
      // genuine HTTPS loopback response with a one-use in-memory certificate.
      const pem=execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1',
        '-subj','/CN=localhost','-keyout','/dev/stdout','-out','/dev/stdout'],{stdio:['ignore','pipe','ignore']});
      server=createServer({key:pem,cert:pem},async (req,res)=>{
        try {
          const chunks=[];
          for await(const chunk of req) chunks.push(chunk);
          const input=new Request(origin+req.url,{method:req.method,headers:req.headers,
            body:chunks.length?Buffer.concat(chunks):undefined});
          const result=new URL(input.url).pathname.startsWith('/api/site/')
            ? await siteGateway(input,{fetch:r=>worker.fetch(r,env)},origin)
            : await worker.fetch(input,env);
          if(!result.ok) errors.push(req.url+' '+result.status);
          const headers=Object.fromEntries(result.headers);
          if(result.headers.has('set-cookie')) headers['set-cookie']=result.headers.getSetCookie();
          res.writeHead(result.status,headers);
          res.end(Buffer.from(await result.arrayBuffer()));
        } catch { errors.push('Local response failed');res.writeHead(500);res.end(); }
      });
      await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
      env.COMMUNITY_ORIGIN=origin='https://127.0.0.1:'+server.address().port;
    }
    await context.route('**/*', route=>{
      const r=route.request();
      return new URL(r.url()).origin!==origin || (live && r.method()!=='GET') ? route.abort() : route.continue();
    });
    const page=await context.newPage();
    page.setDefaultTimeout(7500);
    page.on('pageerror',err=>errors.push(err.name));
    for(const lang of ['en','es','fr','it']) {
      const response=await page.goto(origin+'/'+(lang==='en'?'':lang+'/')+'nodes/');
      assert.equal(response.status(),200);
      assert.match(response.headers()['x-robots-tag'],/noindex/);
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      assert.equal(await page.locator('main a[href="https://github.com/dottape/node-cloudflare#apply-to-the-dottape-registry"]').count(),1);
      await page.locator('#request-code input').waitFor();
      assert.equal(await page.locator('#account').isVisible(),false);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(live) assert.ok(await page.locator('#github').isVisible());
    }
    if (!live) {
      await page.locator('#request-code input').fill('operator@example.test');
      await page.locator('#request-code button').click();
      await page.locator('[name=code]').waitFor();
      await page.locator('[name=code]').fill(code);
      await page.locator('[name=alias]').fill('Operator');
      await page.locator('#confirm-code button').first().click();
      await page.locator('#apply [name=name]').fill('Music Lab');
      await page.locator('[name=origin]').fill('https://node.music-lab.dev');
      for(const check of await page.locator('#apply input[type=checkbox]').all()) await check.check();
      await page.locator('#apply button').click();
      await page.locator('[data-secret] code').waitFor();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await page.getByRole('button',{name:'Verifica il nodo'}).click();
      await page.locator('#mine h3',{hasText:'In revisione'}).waitFor();
      assert.equal(await page.locator('[data-secret]').count(),0);
      assert.equal(await page.locator('#moderation').isVisible(),false);
      await page.locator('#logout').click();
      await page.locator('#request-code input').waitFor();
      assert.equal(await page.locator('#mine article').count(),0);
    }
    assert.deepEqual(errors,[]);
    console.log(engine.name(),live?'4 live anonymous pages passed':'4 locales and simulated operator login, claim, review, logout passed');
  } finally { await b.close(); server?.close(); for(const close of cleanup) close(); }
}
