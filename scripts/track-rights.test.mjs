import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import review from '../conformance/rights/review.json' with { type: 'json' };

// Worked examples only. All claims share one audience, service and time/territory scope.
// The fixture simulates issuer, identity, signature and ledger checks, never legal clearance.
const source = readFileSync(new URL('../docs/rfc/0006-track-rights.md', import.meta.url), 'utf8');
const track = JSON.parse(source.match(/```json\n([\s\S]*?)\n```/)[1]);
const now = '2026-12-14T15:00:00Z';

// requiredSubjects comes from an independent review of the edition. These
// short subject labels are local to the example, not proposed wire IDs.
function offer({ tracks, requiredSubjects, permissions, scope, claims = [] }, use, territory = 'IT', at = now) {
  if (!tracks.length || tracks.length !== requiredSubjects.length) return 'review';
  const refs = new Set();
  for (const [i, { recording, works = [], contributions = [], permissionRefs }] of tracks.entries()) {
    const required = requiredSubjects[i];
    const declared = [
      'master:' + recording,
      ...works.map(id => 'work:' + id),
      ...contributions.map(c => [c.role, c.id, c.target].join(':')),
    ];
    if (!required?.length || required.length !== declared.length || !required.every(s => declared.includes(s)) ||
        !permissionRefs?.length || new Set(permissionRefs).size !== permissionRefs.length) return 'review';
    const covered = new Set();
    for (const id of permissionRefs) {
      const statement = permissions[id];
      if (!statement?.subjects?.some(s => required.includes(s)) || statement.conflict ||
          !Array.isArray(statement.uses)) return 'review';
      for (const subject of statement.subjects) covered.add(subject);
      refs.add(id);
    }
    if (!required.every(s => covered.has(s))) return 'review';
  }
  if (claims.some(c => refs.has(c.ref) && c.use === use &&
      !(c.decision === 'restore' && c.reason?.trim()))) return 'withhold';
  if (!scope.territories.includes(territory) ||
      !(Date.parse(scope.from) <= Date.parse(at) && Date.parse(at) < Date.parse(scope.until))) return 'withhold';
  return [...refs].every(id => permissions[id].uses.includes(use)) ? 'offer' : 'withhold';
}

test('RFC 0006 · one beat restricts both downloads, with credits independent of signatures', () => {
  assert.equal(review.tracks.length, 10);
  assert.deepEqual(track, review.tracks[6]);
  assert.equal(track.recording, review.recording);
  assert.equal(offer(review, 'stream'), 'offer');
  assert.equal(offer(review, 'download'), 'withhold');
  assert.equal(review.authors.every(id => review.verifiedAuthors.includes(id)), false);
  assert.equal(track.contributions.find(c => c.id === 'c2').credit, 'Sol');
});

test('RFC 0006 · declarations cannot omit a beat, a medley work or one underlying right', () => {
  for (const omit of [
    x => x.tracks.splice(6, 1),
    x => x.tracks.length = 0,
    x => x.tracks[6].permissionRefs = [],
    x => delete x.tracks[6].permissionRefs,
    x => x.tracks[6].permissionRefs.pop(),
    x => { x.tracks[6].contributions.pop(); x.tracks[6].permissionRefs.pop(); },
    x => x.tracks[6].works.pop(),
    x => x.tracks[6].permissionRefs.splice(1, 1),
    x => x.tracks[6].permissionRefs.push('lic-master'),
    x => x.permissions['lic-beat'].subjects = ['beat:c4:rec-8'],
    x => x.permissions['lic-song-2'].subjects = ['work:song-2'],
    x => x.tracks[6].contributions[0].target = 'song-2',
  ]) {
    const example = structuredClone(review);
    omit(example);
    for (const use of ['stream', 'download']) assert.equal(offer(example, use), 'review', String(omit));
  }
  const example = structuredClone(review);
  example.permissions['lic-song-2'].uses = ['download'];
  assert.equal(offer(example, 'stream'), 'withhold');
});

test('missing or conflicting evidence calls for review, time and territory restrict delivery', () => {
  const example = structuredClone(review);
  delete example.permissions['lic-voice'];
  assert.equal(offer(example, 'stream'), 'review');
  example.permissions['lic-voice'] = { conflict: true };
  assert.equal(offer(example, 'stream'), 'review');
  assert.equal(offer(review, 'stream', 'FR'), 'withhold');
  assert.equal(offer(review, 'stream', 'IT', review.scope.until), 'withhold');
});

test('a disputed sample suspends covered uses until reasoned reinstatement', () => {
  const example = structuredClone(review);
  example.permissions['lic-beat'].uses.push('download');
  example.requiredSubjects[6].push('sample:c5:rec-7');
  example.tracks[6].contributions.push({ id: 'c5', role: 'sample', target: 'rec-7', credit: 'Field recording' });
  example.tracks[6].permissionRefs.push('lic-sample');
  example.permissions['lic-sample'] = { subjects: ['sample:c5:rec-7'], uses: ['stream', 'download'] };
  assert.equal(offer(example, 'download'), 'offer');
  // Hold a disputed use without changing its original licence or sequence.
  const claim = { ref: 'lic-sample', use: 'download' };
  example.claims = [claim];
  assert.equal(offer(example, 'stream'), 'offer');
  assert.equal(offer(example, 'download'), 'withhold');
  claim.decision = 'restore';
  assert.equal(offer(example, 'download'), 'withhold');
  claim.reason = 'Reviewer confirmed the licence covers this download.';
  assert.equal(offer(example, 'download'), 'offer');
});

test('encoding proofs bind one asset, duration and recording to a verified edition', () => {
  const [flac, opus] = review.mappings;
  const valid = (proof, codec, bytes, edition = review) =>
    edition.editionVerified && proof.verified && proof.edition === edition.edition &&
    proof.recording === edition.recording && proof.durationMs === edition.durationMs &&
    proof.codec === codec && proof.sha256 === createHash('sha256').update(bytes).digest('hex');
  for (const proof of review.mappings) {
    const bytes = 'synthetic ' + proof.codec;
    assert.ok(valid(proof, proof.codec, bytes));
    assert.ok(!valid(proof, proof.codec, bytes + '!'));
    assert.ok(!valid({ ...proof, verified: false }, proof.codec, bytes));
    assert.ok(!valid(proof, proof.codec, bytes, { ...review, editionVerified: false }));
    assert.ok(!valid(proof, proof.codec, bytes, { ...review, durationMs: 180001 }));
  }
  assert.ok(!valid(opus, 'FLAC', 'synthetic FLAC'));
  assert.ok(!valid(flac, 'Opus', 'synthetic Opus'));
});

test('a transfer stops old holder renewals while offline permits retain the earlier deadline', () => {
  const { holderPeriod, transferredAt, priorPermit } = review.copy;
  const renew = grant => Date.parse(now) < Date.parse(grant.until) &&
    (grant.holderPeriod === holderPeriod || grant.independent === true);
  const offline = (permit, at) => Date.parse(at) >= Date.parse(permit.issued) &&
    Date.parse(at) < Math.min(Date.parse(permit.issued) + 86400000, Date.parse(permit.until));
  assert.ok(Date.parse(priorPermit.issued) < Date.parse(transferredAt) && Date.parse(transferredAt) < Date.parse(now));
  assert.ok(!renew(priorPermit));
  assert.ok(renew({ holderPeriod, until: priorPermit.until }));
  assert.ok(renew({ independent: true, until: priorPermit.until }));
  assert.ok(!renew({ independent: true, until: now }));
  assert.ok(offline(priorPermit, '2026-12-15T11:59:59Z'));
  assert.ok(!offline(priorPermit, '2026-12-15T12:00:00Z'));
  assert.ok(!offline({ ...priorPermit, until: now }, now));
});
