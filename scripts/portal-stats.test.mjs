import { assertNoElements } from './helpers/markup.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { renderStats } from '../apps/docs/portals/stats.mjs';

const asOf = '2026-12-15T12:15:00Z';
const zero = { listens: 0, downloads: 0 };
const totals = { listens: 1, downloads: 2 };
const first = { id: 'public', name: 'Harbour Lights', detail: 'A & B', kind: 'edition', ...totals, growth: 1 };
const live = {
  status: 'live', period: 'live', asOf, totals, unassigned: zero,
  rows: [first, { ...first, kind: 'author', name: 'Robin', downloads: 0 },
    { ...first, kind: 'track', name: 'Opening', downloads: 0 }],
  series: [{ bucket: '2026-12-15T12:00:00Z', ...totals }],
};
const render = (snapshot, query = '', lang = 'en') => renderStats({
  snapshot, lang, url: new URL('https://stats.dottape.dev/' + query),
});

test('all four locales expose first events, separate series, UTC exact values and navigable intervals', () => {
  for (const lang of ['en','it','fr','es']) {
    for (const period of ['live','today','7d','30d','12m','all']) {
      const html = render({ ...live, period }, '?period=' + period + '&view=track', lang);
      assert.match(html, /data-live-dashboard/);
      assert.match(html, /data-live-totals/);
      assert.match(html, /<h1 [^>]+>Open Analytics <span>Live/);
      assert.match(html, /<dd>1<\/dd>/);
      assert.match(html, /<dd>2<\/dd>/);
      assert.match(html, /<td>1<\/td><td>2<\/td>/);
      assert.match(html, /Opening/);
      assert.match(html, /<strong>\+1<\/strong>/);
      assert.match(html, /href="\?period=today&amp;view=track"/);
      assert.ok(html.includes('href="?period=' + period + '&amp;view=author"'));
      assert.ok(html.includes('href="/api/analytics/live?period=' + period + '"'));
      assert.match(html, /href="\/api\/analytics\/metrics"/);
      assert.equal(html.match(/aria-current="page"/g)?.length, 2);
      assert.doesNotMatch(html, /style=|<script|example=1|Harbour Lights|Robin/);
    }
  }
});

test('only positive growth is ranked, downloads stay separate and names and credits are escaped', () => {
  const snapshot = { ...live, rows: [
    { ...first, name: '<img src=x>', detail: '<script> & "Water"', growth: -1 },
    { ...first, name: 'Rising', listens: 0, downloads: 0, growth: 10 },
  ] };
  assert.match(render({ ...live, rows: [{ ...first, detail: 'illustrated' }] }, '', 'it'), /Edizione illustrata/);
  const ranking = render(snapshot);
  assert.match(ranking, /&lt;img src=x&gt;/);
  assert.match(ranking, /&lt;script&gt; &amp; &quot;Water&quot;/);
  assert.match(ranking, /<strong>\+10<\/strong>/);
  assertNoElements(ranking, 'img', 'script');
  assert.doesNotMatch(ranking, /<strong>-1/);
  assert.match(ranking, /href="\/cassette-en\.svg#shell"/);
  const transfers = render(snapshot, '?view=downloads');
  assert.match(transfers, /<strong>2<\/strong>/);
  assert.doesNotMatch(transfers, /Rising|On the rise|<strong>1<\/strong>/);
  assert.match(render(live, '?view=author'), /Robin/);
  assert.doesNotMatch(render(live, '?view=author'), /Harbour Lights/);
});

test('legacy totals without an hour are never turned into bars', () => {
  const html = render({ ...live, unassigned: totals, series: [{ ...live.series[0], ...zero }] });
  assert.match(html, /without hourly detail/);
  assert.match(html, /<td>0<\/td><td>0<\/td>/);
  assert.doesNotMatch(html, /<rect class="live-downloads"|No activity/);
});

test('zero activity is distinct from missing data or invalid counts, with no synthetic fallback', () => {
  const empty = render({ ...live, totals: zero, rows: [], series: [] }, '?example=1');
  assert.match(empty, /No activity/);
  assert.match(empty, /<dd>0<\/dd>/);
  for (const snapshot of [null, { status: 'disabled' }, { ...live, totals: { ...zero, listens: -1 } },
    { ...live, series: [{ bucket: 'bad', ...zero }] }, { ...live, rows: [{ ...first, growth: Infinity }] }]) {
    const html = render(snapshot);
    assert.match(html, /temporarily unavailable/);
    assert.doesNotMatch(html, /<dd>|Harbour Lights|<svg class="live-plot"/);
  }
});

test('show reconciled node shares separately from plays, with no percentages for an empty period', () => {
  const both = [{ id:'dottape', downloads:1 }, { id:'unstream', downloads:1 }];
  const output = render({ ...live, deliveries:both, players:[{ id:'unstream-web', listens:1 }] }, '', 'it');
  assert.match(output, /Unstream Web/);
  assert.match(output, /100%/);
  assert.doesNotMatch(render({ ...live, players:[{ id:'unstream-web', listens:2 }] }), /Unstream Web/);
  assertNoElements(render({ ...live, players:[{ id:'<script>', listens:1 }] }), 'script');
  assert.match(output, /Download per nodo/);
  assert.equal(output.match(/50%/g)?.length, 2);
  assert.match(output, /tapes\.unstream\.app/);
  const empty = render({ ...live, totals:zero, deliveries:[{ id:'dottape', downloads:0 }] });
  assert.match(empty, /tapes\.dottape\.dev/);
  assert.doesNotMatch(empty, /NaN|Infinity|tapes\.unstream\.app/);
  for (const deliveries of [undefined, [both[0]], [both[0], both[0]], [{ id:'invalid', downloads:2 }]]) {
    assert.doesNotMatch(render({ ...live, deliveries }), /tapes\.dottape\.dev|tapes\.unstream\.app/);
  }
});

test('music peaks describe observed buckets and the short rankings expand independently', () => {
  const snapshot = { ...live, rows:Array.from({length:5}, (_,i) => ({
    ...first,id:String(i),name:'Record '+i,listens:5-i,growth:i,
  })) };
  for (const [lang, text] of [['it','Picco'],['fr','Pic'],['en','Peak'],['es','Pico']]) {
    const html = render(snapshot,'',lang);
    assert.ok(html.includes('>'+text+' · '));
    assert.match(html, /<details id="live-count-table">/);
    const [main, more] = html.split('<details id="live-rank-listens">');
    assert.match(main,/Record 2/);
    assert.doesNotMatch(main,/Record 3/);
    assert.match(more,/<ol class="live-ranks" start="4">.*?Record 3/s);
    assert.match(more,/<details id="live-rank-growth">/);
    assert.doesNotMatch(render(live,'',lang),/id="live-rank-/);
  }
  assert.doesNotMatch(render({...live,series:[{...live.series[0],...zero}]}),/class="live-peaks"/);
});
