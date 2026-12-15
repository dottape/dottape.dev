import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { readArchive } from '../apps/docs/src/tape/archive.ts';
import { validateTape } from '../apps/docs/src/tape/manifest.ts';

// RFC 0002/0003 conformance model only. The test process stands in for trusted
// devices, verified identities, rights evidence and a single atomic invite store.
// AES-GCM is a local round-trip example, not a proposed wire or key protocol.
const tape = readFileSync('examples/harbour-lights/harbour-lights.tape');
const note = Buffer.from('A personal message for the original recipient');
const week = 7 * 86400;
const issued = 1800000000;
const { subtle } = webcrypto;
const newKey = () => subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
const parameters = (iv, context) => ({ name: 'AES-GCM', iv, additionalData: Buffer.from(context) });

async function seal(key, context, bytes) {
  const iv = randomBytes(12);
  return { iv, bytes: Buffer.from(await subtle.encrypt(parameters(iv, context), key, bytes)) };
}

async function open(key, context, { iv, bytes }) {
  return Buffer.from(await subtle.decrypt(parameters(iv, context), key, bytes));
}

function delivery() {
  const state = { original: true, nodes: [], approved: new Set(), verified: new Set() };
  const invite = { recipient: 'friend', expires: issued + week, status: 'pending' };
  function add(operator, encrypted) {
    if (!state.original || !state.approved.has(operator) || state.nodes.some(n => n.operator === operator)) return false;
    state.nodes.push({ operator, encrypted: structuredClone(encrypted), online: true });
    return true;
  }
  function status() {
    if (!state.nodes.length) return 'local';
    const verified = state.nodes.filter(n => state.verified.has(n.operator));
    if (!state.nodes.some(n => n.online)) return 'unavailable';
    if (verified.length < 2) return state.nodes[0].online ? 'DotTape only' : 'unavailable';
    return verified.every(n => n.online) ? 'federated' : 'degraded';
  }
  function accept(node, recipient, time, coordinated = true) {
    if (!state.nodes[node]?.online || !coordinated || invite.status !== 'pending' ||
        recipient !== invite.recipient || time < issued || time >= invite.expires) return false;
    invite.status = 'accepted';
    return true;
  }
  return { state, invite, add, status, accept };
}

test('Private · no upload without consent and local original, no silent migration or unverified redundancy', () => {
  const { state, status, add, accept } = delivery();
  assert.equal(add('DotTape'), false);
  assert.equal(status(), 'local');
  state.approved.add('DotTape');
  state.original = false;
  assert.equal(add('DotTape'), false);
  state.original = true;
  assert.ok(add('DotTape'));
  state.verified.add('DotTape');
  assert.equal(add('DotTape'), false);
  assert.equal(add('label'), false);
  assert.equal(status(), 'DotTape only');
  state.nodes[0].online = false;
  assert.equal(status(), 'unavailable');
  assert.equal(accept(0, 'friend', issued), false);
  state.nodes[0].online = true;
  assert.equal(accept(0, 'friend', issued + week), false);
  state.approved.add('label');
  assert.ok(add('label'));
  assert.equal(status(), 'DotTape only');
  state.verified.add('label');
  assert.equal(status(), 'federated');
  state.nodes[0].online = false;
  assert.equal(status(), 'degraded');
  state.nodes[1].online = false;
  assert.equal(status(), 'unavailable');
});

test('Private · invited recipient only, explicit one-time acceptance across nodes and exclusive seven-day expiry', () => {
  const { state, invite, add, accept } = delivery();
  for (const operator of ['DotTape', 'label']) {
    state.approved.add(operator);
    add(operator);
  }
  assert.equal(accept(0, 'stranger', issued), false);
  assert.equal(accept(0, 'friend', issued, false), false);
  assert.equal(accept(0, 'friend', issued + week), false);
  assert.equal(invite.status, 'pending');
  assert.ok(accept(0, 'friend', issued + week - 1));
  assert.equal(accept(1, 'friend', issued + week - 1), false);
  const cancelled = delivery();
  cancelled.state.approved.add('DotTape');
  cancelled.add('DotTape');
  cancelled.invite.status = 'cancelled';
  assert.equal(cancelled.accept(0, 'friend', issued), false);
});

function permits(grant, user, action, now, period) {
  return grant.current && !grant.revoked && grant.recipient === user && now >= grant.start && now < grant.end &&
    (grant.period === undefined || grant.period === period) && grant.actions.includes(action) &&
    (action === 'message' || grant.tracks.length > 0) && grant.tracks.every(actions => actions.includes(action));
}

test('Private · acceptance, playback, export and onward sharing are separate decisions', () => {
  const grant = { current: true, recipient: 'friend', period: 1, start: issued, end: issued + 30 * 86400,
    actions: ['listen'], tracks: [['listen', 'download'], ['listen']] };
  const allowed = action => permits(grant, 'friend', action, issued + week, 1);
  assert.ok(allowed('listen'));
  for (const action of ['download', 'offline', 'invite']) assert.equal(allowed(action), false);
  grant.actions.push('download');
  assert.equal(allowed('download'), false);
  grant.tracks[1].push('download');
  assert.ok(allowed('download'));
  assert.equal(permits(grant, 'friend', 'download', issued + week, 2), false);
  assert.equal(permits(grant, 'friend', 'listen', grant.end, 1), false);
  grant.current = false;
  assert.equal(allowed('listen'), false);
  grant.current = true;
  grant.revoked = true;
  assert.equal(allowed('download'), false);
});

test('Private · either encrypted replica restores the exact authorized archive, never the personal message', async () => {
  const archiveKey = await newKey(), noteKey = await newKey(), listeningKey = await newKey();
  const archive = await seal(archiveKey, '17/archive', tape);
  const personal = await seal(noteKey, '17/note', note);
  const { state, add } = delivery();
  for (const operator of ['DotTape', 'label']) {
    state.approved.add(operator);
    assert.ok(add(operator, { archive, personal }));
  }
  for (const node of state.nodes) {
    const { archive, personal } = node.encrypted;
    const file = await open(archiveKey, '17/archive', archive);
    assert.deepEqual(file, tape);
    assert.equal(file.includes(note), false);
    await validateTape(readArchive(file));
    await assert.rejects(open(listeningKey, '17/archive', archive));
    await assert.rejects(open(archiveKey, '17/note', personal));
    await assert.rejects(open(noteKey, '18/note', personal));
    assert.deepEqual(await open(noteKey, '17/note', personal), note);
    personal.bytes[0] ^= 1;
    await assert.rejects(open(noteKey, '17/note', personal));
  }
});

test('Private · sale of copy 17 preserves only the independent dedication grant for the first recipient', () => {
  const message = { current: true, recipient: 'friend', start: issued, end: issued + week,
    actions: ['message'], tracks: [] };
  assert.ok(permits(message, 'friend', 'message', issued + 100, 2));
  assert.equal(permits(message, 'buyer', 'message', issued + 100, 2), false);
  assert.equal(permits(message, 'friend', 'listen', issued + 100, 2), false);
});

test('Private · a personal recovery secret unlocks a key backup, an unrelated account key cannot', async () => {
  const deviceSecret = randomBytes(32);
  const recoverySecret = await newKey();
  const backup = await seal(recoverySecret, 'device-backup', deviceSecret);
  assert.deepEqual(await open(recoverySecret, 'device-backup', backup), deviceSecret);
  await assert.rejects(open(await newKey(), 'device-backup', backup));
});
