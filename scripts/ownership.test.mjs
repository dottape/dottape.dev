import test from 'node:test';
import assert from 'node:assert/strict';
import copy from '../conformance/ownership/copy-17.json' with { type: 'json' };

// Worked decisions for RFC 0003 only. Identity, signature and ledger checks are simulated.
const verifiedAuthors = ({ credits, attestations, edition }) =>
  credits.length > 0 && credits.every(credit => attestations.some(statement =>
    statement.id === credit.id && statement.role === credit.role && statement.signedEdition === edition
  ));

const currentBinding = ({ certificate, edition, state }) =>
  certificate.issuerVerified && certificate.edition === edition
  && state.current && certificate.token === state.token;

function holderClaim(example, account, controlProven) {
  if (!currentBinding(example)) return 'unverified';
  return controlProven && account === example.state.holder ? 'verified' : 'rejected';
}

// The guest has already authenticated and the grant authority has been verified.
function guestMayPlay(example, listener, mode, at) {
  const { state, certificate, guestGrant: grant } = example;
  return currentBinding(example) && grant.token === certificate.token && grant.period === state.period
    && grant.listener === listener && grant.mode === mode && !grant.revoked
    && Date.parse(at) < Date.parse(grant.expiresAt);
}

const now = '2026-12-14T12:00:00Z';

test('DT-08 · holder evidence needs a trusted binding, current state and account control', () => {
  const example = structuredClone(copy);
  assert.equal(holderClaim(example, 'listener-a', true), 'verified');
  assert.equal(holderClaim(example, 'listener-a', false), 'rejected');
  example.state.current = false;
  assert.equal(holderClaim(example, 'listener-a', true), 'unverified');
  example.state.current = true;
  example.certificate.edition = 'different-edition';
  assert.equal(holderClaim(example, 'listener-a', true), 'unverified');
});

test('DT-09 · both artists must attest to the same edition', () => {
  const example = structuredClone(copy);
  assert.ok(verifiedAuthors(example));
  example.attestations[1].signedEdition = 'earlier-edition';
  assert.equal(verifiedAuthors(example), false);
  example.attestations.pop();
  assert.equal(verifiedAuthors(example), false);
});

test('DT-10 · the guest can stream privately within the grant, without owning copy 17', () => {
  const example = structuredClone(copy);
  assert.equal(holderClaim(example, 'listener-c', true), 'rejected');
  assert.ok(guestMayPlay(example, 'listener-c', 'private-stream', now));
  for (const mode of ['offline', 'public-performance', 'download']) {
    assert.equal(guestMayPlay(example, 'listener-c', mode, now), false);
  }
  assert.equal(guestMayPlay(example, 'listener-b', 'private-stream', now), false);
  assert.equal(guestMayPlay(example, 'listener-c', 'private-stream', example.guestGrant.expiresAt), false);
  example.guestGrant.revoked = true;
  assert.equal(guestMayPlay(example, 'listener-c', 'private-stream', now), false);
});

test('DT-08–10 · a transfer preserves authors and ends the previous holder’s delegation', () => {
  const transferred = { ...copy, state: { ...copy.state, holder: 'listener-b', period: 2 } };
  assert.ok(verifiedAuthors(transferred));
  assert.equal(holderClaim(transferred, 'listener-a', true), 'rejected');
  assert.equal(holderClaim(transferred, 'listener-b', true), 'verified');
  assert.equal(guestMayPlay(transferred, 'listener-c', 'private-stream', now), false);
});
