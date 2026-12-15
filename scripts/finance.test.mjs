import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { expenseReport } from '../apps/docs/finance.mjs';
import { documentPage, publicSource } from '../apps/docs/content.mjs';
import { codes } from '../apps/docs/src/i18n/languages.ts';

const csv = readFileSync('apps/docs/public/open-finance.csv', 'utf8');
const header = csv.split('\n')[0] + '\n';
const paid = 'OF-100,2026-12-14,2026-12-12,domain,paid,12.30,REF-0001';
const pending = 'OF-101,2026-12-14,,infrastructure,pending,,';

test('Open Finance · pending rows leave the total unknown and paid rows sum exactly in cents', () => {
  const second = 'OF-102,2026-12-14,2026-12-14,legal,paid,0.07,REF-0002';
  const base = header + paid + '\n' + second;
  assert.match(expenseReport(base, 'en'), /Total paid · €12\.37/);
  const partial = expenseReport(base + '\n' + pending, 'it');
  assert.match(partial, /Subtotale documentato · 12,37\s€.*ancora da verificare/);
  assert.match(partial, /OF-101 .*— \| — \| Da verificare/);
  assert.match(partial, /OF-100 · REF-0001 .*2026-12-12/);
});

test('Open Finance · reject unknown columns, duplicate records, false zeros and private free text', () => {
  for (const row of [
    paid + '\n' + paid, paid + ',private', paid.replace('REF-0001', 'user@example.test'),
    paid.replace('12.30', '12.309'), paid.replace('12.30', '0.00'), paid.replace('12.30', '=12+3'),
    paid.replace('2026-12-12', '2026-12-15'), paid.replace('2026-12-12', '2026-02-31'),
    pending.replace('pending,,', 'pending,0.00,'), pending.replace('pending,,', 'no_activity,0.00,'),
  ]) assert.throws(() => expenseReport(header + row, 'en'), /Invalid Open Finance/);
});

test('Open Finance · four public reports use the same ledger and per-copy assumptions', () => {
  for (const lang of codes) {
    const source = publicSource('open-finance', lang);
    const page = documentPage('open-finance', lang);
    assert.ok(source.includes(expenseReport(csv, lang)));
    assert.ok(page.includes(expenseReport(csv, lang)));
    assert.ok(page.includes('](/open-finance.csv)'));
    assert.ok(source.includes('](https://dottape.dev/open-finance.csv)'));
    const rows = source.split('\n').filter(line => /^\| \d/.test(line));
    assert.equal(rows.length, 4);
    for (const row of rows) {
      const [count, low, middle, high] = row.split('|').slice(1, -1).map(cell => Number(cell.replace(/\D/g, '')));
      assert.deepEqual([low, middle, high], [1, 2, 3].map(mills => count * mills / 1000));
    }
    assert.ok(source.replace(/\D/g, '').includes('950196244855'));
  }
});
