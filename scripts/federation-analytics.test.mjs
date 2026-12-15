import assert from 'node:assert/strict';
import test from 'node:test';
import { openAnalytics, openMetrics } from '../apps/docs/analytics.mjs';

const edition = 'a'.repeat(64);
const week = '2026-12-07';
const now = Date.parse('2026-12-14T00:00:00Z');
const report = { node: 'first', edition, week, side: 'A', position: 1, revision: 1, listens: 27 };
const known = () => ({ authors: ['mira', 'mira'] });
const aggregate = reports => openAnalytics(reports, known, now);
const row = (kind, id, listens = 20) => ({ kind, id, week, listens });

test('aggregate across active replicas, count each author once and withhold unlisted tracks', () => {
  const reports = [report, { ...report, node: 'second', listens: 12 }, { ...report, node: 'private' },
    { ...report, position: 2, listens: 9 }, { ...report, position: 3 }];
  const rows = openAnalytics(reports, (node, tape, side, position) => {
    assert.equal(tape, edition);
    assert.equal(side, 'A');
    if (node === 'private' || position === 3) return null;
    return position === 2 ? { authors: [] } : known();
  }, now);
  assert.deepEqual(rows, [row('author', 'mira', 30), row('edition', edition, 40), row('track', edition + '/A/1', 30)]);
  assert.deepEqual(openAnalytics(reports, () => null, now), []);
  assert.throws(() => openAnalytics(reports, () => true, now));
});

test('each view has its own weekly cutoff across tracks, sides, editions and roles', () => {
  const reports = [{ ...report, listens: 10 }, { ...report, side: 'B', listens: 10 },
    { ...report, edition: 'b'.repeat(64), listens: 19 }, { ...report, week: '2026-11-30', listens: 19 }];
  assert.deepEqual(aggregate(reports), [row('author', 'mira', 30), row('edition', edition)]);
  assert.deepEqual(aggregate(reports.reverse()), [row('author', 'mira', 30), row('edition', edition)]);
});

test('a grant for one reporting week cannot authorize another week', () => {
  const rows = openAnalytics([report, { ...report, week: '2026-11-30' }],
    (_node, _edition, _side, _position, period) => period === week ? known() : null, now);
  assert.deepEqual(rows, aggregate([report]));
});

test('retries are idempotent and a full revision replaces the count regardless of input order', () => {
  const correction = { ...report, revision: 2, listens: 0 };
  assert.deepEqual(aggregate([report, report]), aggregate([report]));
  assert.deepEqual(aggregate([correction, report, correction]), []);
  assert.throws(() => aggregate([report, correction, { ...report, listens: 29 }]), /Conflicting/);
  assert.throws(() => aggregate([{ ...report, listens: Number.MAX_SAFE_INTEGER }, { ...report, node: 'second' }]));
});

test('accept only closed UTC weeks and strictly shaped track counts, never events or identifiers', () => {
  assert.throws(() => openAnalytics([report], known, now - 1));
  assert.equal(aggregate([report]).length, 3);
  for (const change of [{ week: '2026-12-14' }, { week: '2026-12-01' }, { week: '2026-02-30' },
    { week: 'today' }, { side: 'C' }, { position: 0 }, { position: '1' }, { revision: 0 }, { listens: -1 },
    { listens: 2.5 }, { node: 'a/b' }, { edition: edition.toUpperCase() }, { visitor: 'hidden' }, { downloads: 30 }]) {
    assert.throws(() => aggregate([{ ...report, ...change }]));
  }
});

test('OpenMetrics exports the three public views only and rejects extra or unsafe labels and raw counts', () => {
  const rows = aggregate([report]);
  const output = openMetrics(rows);
  assert.match(output, /^# TYPE dottape_weekly_listens gauge\n/);
  assert.ok(output.includes('dottape_weekly_listens{kind="author",id="mira",week="2026-12-07"} 20\n'));
  assert.equal(output.match(/^dottape_weekly_listens\{/gm).length, 3);
  assert.doesNotMatch(output, /first|revision|node=| 27\n/);
  assert.ok(output.endsWith('# EOF\n') && openMetrics([]).endsWith('# EOF\n'));
  assert.throws(() => openMetrics([rows[0], rows[0]]));
  for (const change of [{ id: 'mira"\n' }, { listens: 19 }, { listens: 27 }, { node: 'first' }, { kind: 'node' }]) {
    assert.throws(() => openMetrics([{ ...rows[0], ...change }]));
  }
});
