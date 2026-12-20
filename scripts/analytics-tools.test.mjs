import test from 'node:test';
import assert from 'node:assert/strict';
import { toolEvents } from '../apps/shared/tool-events.ts';

const action = { isTrusted: true };
function setup(product, navigator = {}, origin = product === 'studio' ? 'https://studio.dottape.dev' : 'https://dottape.dev', lang = 'en') {
  const calls = [];
  let box, label, leave;
  const browser = {
    location: { origin }, navigator,
    document: {
      documentElement: { lang },
      createElement: () => ({ append(input, space, text) { box = input; label = text; } }),
    },
    addEventListener(type, handler) { assert.equal(type, 'pagehide'); leave = handler; },
    fetch(url, options) { calls.push({ url, ...options }); },
  };
  const measure = toolEvents(product, { append() {} }, browser);
  const consent = checked => { box.checked = checked; box.onchange(action); };
  return { measure, calls, box, label, leave, consent };
}

test('permission starts off, ends on pagehide, and cannot be restored for pending work', () => {
  const { measure, consent, leave, calls, box } = setup('studio');
  assert.equal(measure(action), undefined);
  consent(true);
  assert.equal(measure({ isTrusted: false }), undefined);
  const pending = measure(action);
  consent(false);
  consent(true);
  pending('tape_export_succeeded');
  const leaving = measure(action);
  leave();
  assert.equal(box.checked, false);
  leaving('tape_export_failed');
  assert.equal(measure(action), undefined);
  assert.deepEqual(calls, []);
});

test('one product outcome per real action, with the canonical sender', () => {
  for (const [product, events] of [
    ['studio', ['tape_export_succeeded', 'tape_export_failed']],
    ['dottape', ['tape_validation_succeeded', 'tape_validation_failed', 'example_tape_download_requested']],
  ]) {
    const { measure, consent, calls } = setup(product);
    consent(true);
    for (const event of events) {
      const finish = measure(action);
      finish(event);
      finish(event);
    }
    measure(action)('tape_completed');
    measure(action)(product === 'studio' ? 'tape_validation_failed' : 'tape_export_failed');
    assert.deepEqual(calls.map(call => JSON.parse(call.body)), events.map(event => ({
      schemaVersion: 1, product, platform: 'web', distribution: 'web', event,
    })));
    for (const call of calls) {
      assert.equal(call.credentials, 'omit');
      assert.equal(call.referrerPolicy, 'no-referrer');
      assert.equal(call.url, 'https://' + (product === 'studio' ? 'studio.' : '') + 'dottape.dev/api/analytics/events/v1');
    }
  }
});

test('no UI on preview, wrong origin, GPC or DNT, privacy and offline status rechecked at completion', () => {
  for (const origin of ['https://preview.dottape.dev', 'https://studio.dottape.dev']) {
    assert.equal(setup('dottape', {}, origin).box, undefined);
  }
  for (const signal of [{ globalPrivacyControl: true }, { doNotTrack: '1' }, { msDoNotTrack: 'yes' }, { onLine: false }]) {
    if (!('onLine' in signal)) assert.equal(setup('studio', signal).box, undefined);
    const navigator = {};
    const { measure, consent, calls } = setup('studio', navigator);
    consent(true);
    const finish = measure(action);
    Object.assign(navigator, signal);
    finish('tape_export_failed');
    assert.deepEqual(calls, []);
  }
});

test('each tool has distinct labels for all four languages', () => {
  for (const product of ['dottape', 'studio']) {
    assert.equal(new Set(['en', 'it', 'fr', 'es'].map(lang => setup(product, {}, undefined, lang).label)).size, 4);
  }
});
