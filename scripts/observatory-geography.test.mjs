import { assertNoElements } from './helpers/markup.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { geography, geographyCSS } from '../apps/docs/portals/geography.mjs';
import { definitions } from '../apps/docs/observatory/model.mjs';
import { sources } from '../apps/docs/observatory/properties.mjs';
import { paths } from '../apps/docs/portals/world.mjs';

const metrics = ['http_requests','web_referrals','github_referrer_views'].map(id => ({id,...definitions[id]}));
const row = (metric,dimensions,value,end=1,property='docs') =>
  ({metric,dimensions,value,end,property,publishedAt:end,availability:'available'});
const render = (rows,lang='en',section='web',selected,period='24h') =>
  geography({metrics,rows,period,sources},lang,section,selected);

test('the map shades only published countries and shows exact sums independently of domains and totals', () => {
  const page = render([
    row('http_requests',{country:'IT'},20),row('http_requests',{country:'FR'},15),
    row('http_requests',{country:'IT'},10,2,'studio'),row('http_requests',{},900),
    row('http_requests',{country:'IT',referrer:'github.com'},1500),
    row('http_requests',{country:'ZZ'},12),row('http_requests',{country:'DE'},0),
    row('web_referrals',{referrer:'github.com'},16),
  ]);
  assert.ok(page.includes(paths.IT) && page.includes(paths.FR) && page.includes(paths.US));
  assert.ok(page.includes('id="geo-IT"') && page.includes('href="#geo-IT"'));
  assert.ok(page.includes('<title>France · 15</title>') && page.includes('fill-opacity="0.5"'));
  assert.ok(page.includes('<title>Germany · 0</title>') && !page.includes('id="geo-US"'));
  assert.ok(page.includes('<td>30</td>') && page.includes('<strong>57</strong>'));
  assert.ok(page.includes('Table only') && !page.includes('id="geo-ZZ"'));
  assert.ok(page.includes('<strong>16</strong>'));
  assert.match(page, /<th scope="row">github\.com<svg /);
  assert.equal(page.match(/<table /g).length,2);
  assert.equal(page.match(/role="region"/g).length,2);
  assert.ok(page.includes('Partial coverage') && page.includes('role="img"'));
  assert.ok(!/<script|style=|NaN|undefined|<details/.test(page));
});

test('GitHub uses the last published rolling count per domain and repository, regardless of row order', () => {
  const hit = (referrer,value,end,repo) => row('github_referrer_views',{referrer},value,end,repo);
  const page = render([
    hit('google.com',20,8,'standard'),hit('google.com',77,5,'standard'),
    hit('google.com',15,4,'node-template'),hit('github.com',30,7,'standard'),
    hit('github.com',40,8,'standard'),row('web_referrals',{referrer:'reddit.com'},110),
  ],'en','github');
  assert.match(page,/<strong>75<\/strong>/);
  assert.match(page,/<td>35<\/td>/);
  assert.match(page,/<td>40<\/td>/);
  assert.match(page,/14-day/);
  assert.match(page,/section=github&amp;metric=github_referrer_views&amp;period=7d/);
  assert.doesNotMatch(page,/reddit.com|geo-world|<td>77<\/td>/);
});

test('only approved external domains with a single published dimension can appear in the web ranking', () => {
  const referral = referrer => row('web_referrals',{referrer},25);
  const page = render([
    referral('google.com'),referral('google.com'),referral('private.example'),referral('stats.dottape.dev'),
    referral('Google.com/path'),referral('https://github.com/?q=secret'),referral('<script>'),referral('other'),
    {...referral('linkedin.com'),availability:'suppressed'},
    row('web_referrals',{referrer:'x.com',country:'IT'},30),
    row('http_requests',{referrer:'reddit.com'},99),
  ],'en','web','web_referrals');
  assert.match(page,/<td>50<\/td>/);
  assert.match(page,/section=web&amp;metric=web_referrals&amp;period=7d/);
  assertNoElements(page, 'script');
  assert.doesNotMatch(page,/private\.example|stats\.dottape\.dev|secret|linkedin\.com|reddit\.com|geo-world|x\.com/);
});

test('empty states, country names and controls are localized with no imputed counts or unavailable charts', () => {
  for (const [lang,name,notice] of [
    ['en','Italy','publication threshold'],['it','Italia','soglia di pubblicazione'],
    ['fr','Italie','seuil de publication'],['es','Italia','umbral de publicación'],
  ]) {
    const empty = render([],lang);
    assert.ok(empty.includes(notice) && empty.includes('geo-hatch') && empty.includes('geo-empty'));
    assert.ok(!/<strong>|<td>|id="geo-IT"/.test(empty));
    const page = render([row('http_requests',{country:'IT'},20)],lang,'web','http_requests','7d');
    assert.ok(page.includes(name+' · IT') && !page.includes('metric=web_referrals'));
    assert.ok(!render([],lang,'github',null,'7d').includes('period=7d'));
  }
  assert.equal(render([],'en','overview'),'');
  assert.equal(render([],'en','web','http_visits'),'');
  assert.match(geographyCSS,/:focus-within/);
  assert.match(geographyCSS,/var\(--accent\)/);
});
