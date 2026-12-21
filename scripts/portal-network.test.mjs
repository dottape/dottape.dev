import { assertNoElements } from './helpers/markup.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { renderNetwork, networkCSS, nodeStatus } from '../apps/docs/portals/network.mjs';
import { nodes, demos } from '../apps/docs/registry/pins.mjs';

const now = Date.parse('2026-12-15T12:00Z');
const at = minutes => new Date(now + minutes * 60000).toISOString();
const fixture = () => ({
  nodes: nodes.map(node => ({ ...node, status: 'ready', sampledAt: now - 60000,
    authorizedUntil: at(720), renewedAt: at(-720) })),
  editions: demos.map(pin => ({ digest: pin.edition,
    replicas: nodes.map(node => ({ node: node.id, codec: 'wav', bytes: pin.bytes,
      archive: pin.archive, checkedAt: now - 1000, url: node.origin + '/tapes/' + pin.archive + '.tape' })),
  })),
});
const render = (catalog, lang = 'en') => renderNetwork({ catalog, lang, now, url: new URL('https://network.dottape.dev/') });
const totals = page => Array.from(page.match(/<dl class="network-totals">(.+?)<\/dl>/s)[1].matchAll(/<dd>([^<]+)<\/dd>/g), m => m[1]);

test('the localized blueprint and availability matrix identify two nodes and three separate public tapes', () => {
  for (const [lang, heading] of Object.entries({ en: 'Network', it: 'Rete', fr: 'Réseau', es: 'Red' })) {
    const page = render(fixture(), lang);
    assert.ok(page.includes('<h1>' + heading + '</h1>'));
    assert.match(page, /<svg [^>]+role="img" aria-label="[^"]+"/);
    assert.match(page, /<figcaption>/);
    assert.doesNotMatch(page, /<main|<nav|<script|<style|style=|undefined/);
    assert.deepEqual(totals(page), ['2', '3', '6']);
    for (const pin of demos) {
      const prefix = 'https://registry.dottape.dev/' + (lang === 'en' ? '' : lang + '/');
      assert.equal(page.split('href="' + prefix + '?edition=' + pin.edition + '"').length - 1, 2);
    }
    for (const date of [at(720), at(-720), at(-1)]) assert.ok(page.includes('datetime="' + date + '"'));
    assert.match(page, /11:59/);
  }
  assert.match(networkCSS, /\.network-schematic/);
  assert.doesNotMatch(networkCSS, /url\(|@import/);
});

test('operator readiness gates all replicas even before a file check expires', () => {
  for (const [change, status] of [
    [{ status: 'degraded' }, 'Degraded'], [{ status: 'unverified' }, 'Unverified'],
    [{ authorizedUntil: at(0) }, 'Unverified'], [{ authorizedUntil: null }, 'Unverified'],
    [{ sampledAt: now - 900000 }, 'Check expired'], [{ sampledAt: now + 1 }, 'Check expired'],
    [{ status: 'stale' }, 'Check expired'], [{ origin: 'https://other.invalid' }, 'Unknown'],
  ]) {
    const catalog = fixture();
    Object.assign(catalog.nodes[0], change);
    const page = render(catalog);
    assert.deepEqual(totals(page), ['1', '3', '3']);
    assert.ok(page.includes(status));
    assert.equal(page.match(/href="https:\/\/registry\./g)?.length, 3);
  }
});

test('archive verification is per edition and node, distinct from node health', () => {
  const catalog = fixture();
  const [first, second, third] = catalog.editions;
  first.replicas[0].checkedAt = now - 7200000;
  first.replicas[1].checkedAt = now + 1;
  second.replicas[0].archive = demos[0].archive;
  second.replicas[1].url = 'https://tapes.unstream.app/other.tape';
  third.replicas[1].bytes++;
  third.replicas.push({ ...third.replicas[0] });
  const page = render(catalog);
  assert.deepEqual(totals(page), ['2', '1', '1']);
  assert.ok(page.includes('?edition=' + demos[2].edition));
  assert.doesNotMatch(page, /other\.tape/);
});

test('a missing catalog has no invented zeroes, links or timestamps and no untrusted fields are rendered', () => {
  const page = render(null);
  assert.deepEqual(totals(page), ['—', '—', '—']);
  assert.match(page, /registry is unavailable/);
  assert.doesNotMatch(page, /<time |\?edition=|data-state="ready"/);
  const hostile = fixture();
  hostile.nodes[0].status = '<script>';
  hostile.nodes[0].renewedAt = '"><script>';
  hostile.editions[0].title = '<script>';
  hostile.editions[1].replicas[0].url = 'javascript:alert(1)';
  const invalid = render(hostile);
  assertNoElements(invalid, 'script');
  assert.doesNotMatch(invalid, /javascript:|Invalid Date/);
  assert.deepEqual(totals(invalid), ['1', '3', '3']);
});

test('registry status precedes the copy matrix and distinguishes a failed check from an expired one', () => {
  const data = fixture();
  data.nodes[0].status = 'unreachable';
  assert.ok(render(data).indexOf('network-operators') < render(data).indexOf('network-matrix'));
  for (const lang of ['en','it','fr','es']) {
    const status = nodeStatus(lang,data,now);
    assert.match(status,/data-state="unreachable"/);
    assert.match(status,/data-state="ready"/);
    assert.match(status,/11:59 UTC/);
    assert.doesNotMatch(status,/undefined/);
    assert.equal(nodeStatus(lang,data,now+15*60000).match(/data-state="stale"/g).length,2);
    assert.equal(nodeStatus(lang,null,now).match(/data-state="unknown"/g).length,2);
  }
});
