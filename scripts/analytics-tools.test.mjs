import test from 'node:test';
import assert from 'node:assert/strict';
import { toolEvents } from '../apps/shared/tool-events.ts';

const action = { isTrusted: true };
function setup(product, navigator = {}, origin = product === 'studio' ? 'https://studio.dottape.dev' : 'https://dottape.dev', lang = 'en') {
  const calls = [];
  let box, label, leave;
  const elements = {};
  function createElement(tag) {
    const element = {
      append(...children) { if (tag==='label') [box,,label] = children; },
      setAttribute() {},
      replaceChildren(...children) { this.textContent = children.map(child => child.textContent).join('\n'); },
    };
    elements[tag] = element;
    return element;
  }
  const browser = {
    location: { origin }, navigator,
    document: {
      documentElement: { lang },
      createElement,
    },
    addEventListener(type, handler) { assert.equal(type, 'pagehide'); leave = handler; },
    fetch(url, options) { calls.push({ url, ...options }); return {status:204}; },
  };
  const measure = toolEvents(product, { append() {} }, browser);
  const consent = checked => { box.checked = checked; box.onchange(action); };
  return { measure, calls, box, label, leave, consent, elements, browser };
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

const settle = () => new Promise(resolve => setImmediate(resolve));

test('consented log shows the endpoint and groups outcomes without any payload or chronology', async () => {
  const {measure, consent, elements, browser, leave} = setup('studio');
  const {details, div, code, button} = elements;
  assert.ok(details.hidden);
  consent(true);
  assert.equal(details.hidden,false);
  assert.equal(code.textContent,'https://studio.dottape.dev/api/analytics/events/v1');
  const report = () => measure(action)('tape_export_succeeded');
  report();
  report();
  browser.fetch = () => ({ status: 403 });
  report();
  browser.fetch = () => { throw Error('private-file.tape'); };
  report();
  browser.navigator.onLine = false;
  report();
  browser.navigator.doNotTrack = '1';
  report();
  measure(action)('private-file.tape');
  await settle();
  assert.equal(div.textContent.split('\n').length,5);
  for (const result of ['Accepted by server × 2','Unexpected server response × 1','Delivery unconfirmed × 1','Offline, discarded × 1','Not sent × 1']) {
    assert.ok(div.textContent.includes('tape_export_succeeded · '+result));
  }
  assert.doesNotMatch(div.textContent,/private|\d{2}:|schemaVersion/);
  button.onclick();
  assert.equal(div.textContent,'No results yet.');
  leave();
  assert.ok(details.hidden);
});

test('clearing, withdrawing, or leaving invalidates outstanding log updates in all locales', async () => {
  const titles = new Set();
  for (const lang of ['en','it','fr','es']) {
    const {measure, consent, elements, browser, leave} = setup('dottape', {}, undefined, lang);
    titles.add(elements.summary.textContent);
    consent(true);
    for (const reset of [() => elements.button.onclick(), () => { consent(false); consent(true); }, leave]) {
      let resolve;
      browser.fetch = () => new Promise(done => { resolve = done; });
      measure(action)('tape_validation_succeeded');
      reset();
      resolve({status:204});
      await settle();
      assert.doesNotMatch(elements.div.textContent,/tape_validation/);
    }
    assert.ok(elements.details.hidden);
  }
  assert.equal(titles.size,4);
});
