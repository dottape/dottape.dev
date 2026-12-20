import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const {chromium,webkit} = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const live = process.argv.includes('--live');
const folder = 'output/playwright/observatory';
await mkdir(folder,{recursive:true});
const urls = live ? ['https://stats.dottape.dev','https://registry.dottape.dev','https://studio.dottape.dev','https://dottape.dev'] :
  ['http://127.0.0.1:8818/stats','http://127.0.0.1:8818/registry','http://127.0.0.1:8795','http://127.0.0.1:8793'];
for (const [engine,width,colorScheme] of [[chromium,1180,'light'],[webkit,375,'dark']]) {
  const b = await engine.launch();
  try {
    const page = await b.newPage({viewport:{width,height:820},colorScheme});
    for (const [i,path,selector] of [[0,'/it/?section=network','[name=metric]'],[1,'/it/','[name=node]'],
      [2,'/it/','#quality'],[3,'/it/open-finance/','#fee'],[0,'/it/','[data-dt-theme]'],[3,'/it/','language'],[3,'/it/','theme']]) {
      await page.goto(urls[i]+path,{waitUntil:'domcontentloaded'});
      if (selector==='[name=metric]') await page.locator('.obs-filters > summary').click();
      if (selector==='#quality' && !(await page.locator(selector).isVisible())) {
        await page.locator('.settings details summary').click({timeout:6000});
      }
      const main = ['theme','language'].includes(selector);
      const select = page.locator(main ? (selector==='theme' ? 'starlight-theme-select select' : '[data-language] select') : 'select'+selector).first();
      await select.waitFor({state:'visible',timeout:6000});
      const style = await select.evaluate(el=>{
        const s=getComputedStyle(el);
        return [s.appearance,parseFloat(s.paddingRight),s.backgroundImage,el.getBoundingClientRect().right<=innerWidth];
      });
      assert.ok((main || (style[1]>=28 && style[2]!=='none')) && style[3],selector+' '+style);
      if (style[0]==='base-select') {
        await select.click();
        await page.waitForFunction(()=>document.querySelector('select:open'),undefined,{timeout:3000});
        if (selector==='[name=metric]') await page.screenshot({path:folder+'/picker-'+engine.name()+'.png'});
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Escape');
        assert.equal(await select.evaluate(el=>el.matches(':open')),false);
      }
    }
    console.log(engine.name(),'7 Blueprint fields and supported pickers passed');
  } finally {await b.close();}
}
