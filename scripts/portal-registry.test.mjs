import assert from 'node:assert/strict';
import test from 'node:test';
import { renderRegistry, registryCSS } from '../apps/docs/portals/registry.mjs';
import { demos, nodes } from '../apps/docs/registry/pins.mjs';

const now = Date.parse('2026-12-15T12:00Z');
const catalog = { nodes, editions: demos.map(pin => ({
  digest: pin.edition, title: pin.title, profile: pin.profile, trackCount: pin.segmentsPerTrack ? 18 : 2,
  editionCredits: pin.segmentsPerTrack ? [] : [{ party: pin.profile === 'illustrated' ? 'Robin Vale' : 'artist-a', role: 'composer' }],
  replicas: nodes.map(n => ({ node: n.id, archive: pin.archive, bytes: pin.bytes, codec: 'wav',
    url: n.origin + '/tapes/' + pin.archive + '.tape', checkedAt: now })),
})) };
const render = (query = '', options = {}) => renderRegistry({
  lang: 'en', catalog, now, url: new URL('https://registry.dottape.dev/' + query), ...options,
});
const detail = {
  ...catalog.editions[2], tracks: ['A', 'B'].flatMap(side => Array.from({ length: 9 }, (_, i) => ({
    side, position: i + 1, title: 'Movement ' + side + (i + 1),
    segments: Array.from({ length: 40 }, (_, j) => ({ position: 40 * i + j + 1, credits: [] })),
  }))),
};
const path = '?edition=' + detail.digest;

test('localized server rendering gives each pinned cassette its own label and detail link', () => {
  for (const [lang, word] of Object.entries({ en: 'Search', it: 'Cerca', es: 'Buscar', fr: 'Rechercher' })) {
    const page = render('', { lang });
    assert.ok(page.includes(word));
    assert.equal(new Set(page.match(/<svg.*?<\/svg>/gs)).size, 3);
    for (const pin of demos) assert.ok(page.includes('?edition=' + pin.edition));
    assert.doesNotMatch(page, /<main|<script|style=|undefined/);
  }
  assert.ok(registryCSS.includes('.registry-grid'));
});

test('filter on the server by title, node, contribution ID and exact local author', () => {
  const count = query => (render(query).match(/class="registry-item"/g) ?? []).length;
  assert.equal(count('?q=harbour&node=unstream'), 2);
  assert.equal(count('?q=unstream+HOME'), 1);
  assert.equal(count('?author=Robin%20Vale'), 1);
  assert.equal(count('?q=artist-a'), 1);
  assert.equal(count('?node=other'), 0);
  assert.match(render('?q=unknown'), /No editions match/);
  assert.match(render('?q=%22%3E%3Cscript%3E'), /&quot;&gt;&lt;script&gt;/);
  assert.match(render('', { catalog: null }), /temporarily unavailable/);
});

test('show eighteen grouped movements, preserve segment credits and provide both verified file links', () => {
  const entry = structuredClone(detail);
  entry.tracks[0].segments[39].credits.push({ party: 'A & B', role: '<guest>' });
  const page = render(path, { detail: entry });
  assert.equal(page.match(/class="registry-number"/g).length, 18);
  assert.ok(page.includes('Movement B9') && page.includes('#40') && page.includes('&lt;guest&gt;'));
  for (const r of entry.replicas) assert.ok(page.includes('href="' + r.url + '"'));
  assert.ok(page.includes('<code>' + entry.digest + '</code>'));
  assert.ok(page.includes('<code>' + entry.replicas[0].archive + '</code>'));
});

test('never render a substituted endpoint, stale probe, unpinned demo or wrong detail', () => {
  const entry = structuredClone(detail);
  entry.replicas[0].url += '?secret=hidden';
  entry.replicas[1].checkedAt = now - 7200000;
  assert.match(render(path, { detail: entry }), /currently unavailable/);
  assert.match(render('?edition=' + demos[0].edition, { detail }), /currently unavailable/);
  assert.doesNotMatch(render('', { catalog: { editions: [{ ...detail, digest: 'x' }] } }), /On the way home/);
});
