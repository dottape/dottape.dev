import { assertNoElements } from './helpers/markup.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { repositories, repositoriesCSS } from '../apps/docs/portals/repositories.mjs';
import { definitions } from '../apps/docs/observatory/github.mjs';
import { publicProperties, sources, day } from '../apps/docs/observatory/properties.mjs';

const metrics = Object.entries(definitions).map(([id,m]) => ({id,...m}));
const properties = publicProperties.filter(p => p.category === 'github');
const now = Date.parse('2026-12-15T12:00Z');
const midnight = Date.parse('2026-12-15T00:00Z');
const row = (metric,value,ago=1,property='standard') => ({
  metric:'github_'+metric,property,value,start:midnight-ago*day,end:midnight-(ago-1)*day,
  dimensions:{},availability:'available',completeness:1,
});
const render = (rows,params='',lang='en') => repositories({
  generatedAt:now,metrics,properties,sources,rows,period:'7d',
},lang,new URL('https://stats.dottape.dev/?section=github&period=7d'+params));

test('compare one reading per repository, with published traffic sums and latest daily unique counts only', () => {
  const page = render([
    row('stars',15),row('stars',49,2),row('stars',30,1,'node-template'),row('forks',0),
    row('views',30),row('views',25,2),row('views',999,0),row('clones',17),row('clones',18,2),
    row('unique_visitors',24),row('unique_visitors',22,2),row('unique_cloners',14),
    {...row('views',125),dimensions:{country:'IT'}},
    {...row('unique_visitors',72),start:midnight-5*day},
  ]);
  assert.equal(page.match(/class="repo-panel"/g).length,8);
  assert.match(page,/href="\?section=github&amp;property=standard&amp;period=7d"/);
  assert.match(page,/<strong>15<\/strong>/);
  assert.match(page,/width="80" fill="var\(--accent\)"/);
  assert.match(page,/<strong>55<\/strong>/);
  assert.match(page,/<strong>35<\/strong>/);
  assert.match(page,/<strong>0<\/strong>/);
  assert.match(page,/<b>24<\/b><br>2026-12-14 UTC/);
  assert.match(page,/<b>14<\/b><br>2026-12-14 UTC/);
  assertNoElements(page, 'script', 'details');
  assert.doesNotMatch(page,/>46<|>49<|>72<|>999<|NaN|undefined|style=/);
});

test('selected repository shows development readings, a safe external link, and comparison navigation', () => {
  const html = render([row('watchers',42),row('commits',9),row('commits',900,1,'node-template')],'&property=standard');
  assert.match(html,/Development activity/);
  assert.match(html,/<strong>42<\/strong>/);
  assert.match(html,/href="https:\/\/github.com\/dottape\/dottape.dev"/);
  assert.match(html,/href="\?section=github&amp;period=7d"/);
  assert.doesNotMatch(html,/node-cloudflare|>900<|class="repo-bar"/);
  const filtered = render([row('stars',100),row('unique_visitors',20)],'&metric=github_unique_visitors');
  assert.match(filtered,/property=standard&amp;period=7d&amp;metric=github_unique_visitors/);
  assert.match(filtered,/<strong>20<\/strong>/);
  assert.doesNotMatch(filtered,/<strong>100<\/strong>/);
  assert.equal(render([],'&metric=github_referrer_views'),'');
});

test('missing traffic is distinct from zero and partial and stale readings stay labelled in each language', () => {
  for (const [lang,heading,partial,stale] of [
    ['en','Repositories','Partial','Stale'],['it','Repository','Parziale','Non aggiornato'],
    ['fr','Dépôts','Partiel','Périmé'],['es','Repositorios','Parcial','Desactualizado'],
  ]) {
    const page = render([{...row('views',40),completeness:0.5},{...row('forks',8),availability:'stale'}],'',lang);
    for (const text of [heading,partial,stale,'—']) assert.ok(page.includes(text),text);
    assert.doesNotMatch(page,/<strong>0<\/strong>/);
  }
  assert.match(repositoriesCSS,/grid-template-columns/);
  assert.match(repositoriesCSS,/var\(--mono\)/);
});

test('kit panels credit Unstream, distinguish missing data from zero and show published traffic', () => {
  for (const lang of ['en','it','fr','es']) {
    const page=render([], '',lang);
    assert.match(page,/href="https:\/\/unstream\.app\/">Unstream<\/a>/);
    for(const id of ['tapekit-swift','tapekit-kotlin','tapekit-qt','tapekit-js','account-kit']) {
      assert.ok(page.includes('property='+id+'&amp;period=7d'));
      const detail=render([row('stars',0,1,id),row('views',34,1,id)],'&property='+id,lang);
      assert.ok(detail.includes('href="https://github.com/dottape/'+id+'"'));
      assert.match(detail,/<strong>0<\/strong>/);
      assert.match(detail,/—<\/span>/);
      assert.match(detail,/GitHub Traffic/);
      assert.match(detail,/<strong>34<\/strong>/);
    }
  }
  assert.match(render([],'&metric=github_views'),/property=account-kit/);
  assert.doesNotMatch(render([],'&property=standard'),/Unstream/);
});
