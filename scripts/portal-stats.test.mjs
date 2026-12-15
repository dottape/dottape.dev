import test from 'node:test';
import assert from 'node:assert/strict';
import { renderStats, statsCSS } from '../apps/docs/portals/stats.mjs';

const now = Date.parse('2026-12-15T12:00:00Z');
const week = '2026-12-07';
const digest = 'a'.repeat(64);
const play = { kind: 'edition', id: digest, week, listens: 230 };
const published = { status: 'published', rows: [play] };
const catalog = { editions: [{ digest, title: '<script> & "Water"', tracks: [
  { side: 'A', position: 2, title: 'The other side', credits: [{ profile: 'a1', name: 'Fictional artist' }] },
] }] };
const render = (snapshot, params = '', lang = 'en', time = now) => renderStats({
  snapshot, lang, now: time, catalog, url: new URL('https://stats.dottape.dev/' + params),
});

test('each locale renders four example views with separate weeks, accessible charts and local links', () => {
  for (const lang of ['en', 'it', 'fr', 'es']) {
    for (const kind of ['author', 'edition', 'track', 'downloads']) {
      const html = render({ status: 'disabled', rows: [play] }, '?view=' + kind, lang);
      assert.match(html, /<h1>.+<\/h1>/);
      assert.equal(html.match(/aria-current="page"/g)?.length, 1);
      assert.match(html, new RegExp('view=' + kind + '&amp;week=2026-11-30'));
      assert.match(html, /<table class="stats-chart" aria-label="[^"]+"/);
      assert.match(html, /<th scope="row">/);
      assert.match(html, /<svg class="stats-meter"/);
      assert.match(html, /href="\/api\/analytics\/weekly"/);
      assert.match(html, /href="\/api\/analytics\/metrics"/);
      assert.doesNotMatch(html, /<script|<style|style=|https?:|<main|<nav|<footer|Water|Fictional artist/i);
    }
  }
  assert.doesNotMatch(statsCSS, /url\(|@import/);
});

test('the first public week uses a UTC calendar and no fictitious chart until explicitly requested', () => {
  const snapshot = { status: 'published', rows: [] };
  const page = render(snapshot, '?view=track');
  assert.match(page, /datetime="2026-12-21T00:00:00.000Z"/);
  assert.match(page, /<strong>20<\/strong>/);
  assert.match(page, /href="\?example=1&amp;view=track"/);
  assert.match(page, /Unstream settings/);
  assert.doesNotMatch(page, /<table|Soft Relay|Studio 04|>0<|Reporting is off/);
  const example = render(snapshot, '?example=1&view=track&week=2026-11-30');
  assert.match(example, /Window Seat/);
  assert.match(example, /Illustrative data/);
  assert.match(example, /Back to public data/);
  assert.match(example, /view=track&amp;example=1&amp;week=2026-12-07/);
  assert.doesNotMatch(example, /Reporting is off|<section class="stats-pending"/);
  const before = render(snapshot, '', 'en', Date.parse('2026-12-20T23:59:59Z'));
  const after = render(snapshot, '', 'en', Date.parse('2026-12-21T00:00:00Z'));
  assert.match(before, /2026-12-21T00:00:00.000Z/);
  assert.match(after, /2026-12-28T00:00:00.000Z/);
});

test('published plays use only the selected rows, escape display names and ignore example injection', () => {
  const source = { ...published, rows: [play, { ...play, week: '2026-11-30', listens: 810 },
    { ...play, kind: 'track', id: digest + '/A/2', listens: 120 },
    { ...play, kind: 'author', id: 'a1', listens: 90 }] };
  const page = render(source, '?view=edition&example=1');
  assert.match(page, /&lt;script&gt; &amp; &quot;Water&quot;/);
  assert.match(page, /<strong>230<\/strong>/);
  assert.doesNotMatch(page, /Soft Relay|Illustrative data|<script>|<strong>(810|90|120)<\/strong>/);
  assert.match(render(source, '?view=author'), /Fictional artist/);
  assert.match(render(source, '?view=track'), /The other side/);
  assert.match(render(source, '?view=edition&week=2026-11-30'), /<strong>810<\/strong>/);
  assert.doesNotMatch(render(source, '?view=%22%3E%3Cscript%3E&week=<img>'), /<img>|<script>/);
});

test('downloads are a separate weekly edition series and never use plays or inferred totals', () => {
  const downloads = [{ kind: 'edition', id: digest, week, downloads: 70 }];
  const page = render({ ...published, downloads }, '?view=downloads');
  assert.match(page, /<strong>70<\/strong>/);
  assert.match(page, /HEAD/);
  assert.doesNotMatch(page, /<strong>230<\/strong>|Soft Relay|90%/);
  assert.doesNotMatch(render({ ...published, downloads }, '?view=edition'), /<strong>70<\/strong>/);
  assert.doesNotMatch(render(published, '?view=downloads'), /<table|<strong>230<\/strong>/);
  for (const values of [[{ ...downloads[0], kind: 'author' }], [{ ...downloads[0], downloads: 15 }], [play]]) {
    assert.doesNotMatch(render({ ...published, downloads: values }, '?view=downloads'), /<table|Soft Relay/);
  }
});

test('invalid, expired or unavailable sources never substitute sample or unpublished rows', () => {
  for (const snapshot of [null, { ...published, status: 'expired' }, { ...published, rows: [play, play] },
    { ...published, rows: [{ ...play, week: '2026-12-14' }] }, { ...published, rows: [{ ...play, listens: 16 }] }]) {
    assert.doesNotMatch(render(snapshot, '?view=edition&example=1'), /<table|Soft Relay|Water|<strong>230<\/strong>/);
  }
});
