import test from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../apps/docs/community/oauth-view.mjs';
import { passkeyView } from '../apps/docs/community/passkey-view.mjs';

const nonce = 'sample-nonce';
const account = { alias: 'Reader', email: 'reader@example.test' };

test('the explicit passkey choice precedes the email form in every issuer language', () => {
  for (const [lang, label] of Object.entries({
    en: 'Sign in with a passkey', it: 'Accedi con una passkey',
    fr: 'Se connecter avec une clé d’accès', es: 'Acceder con una llave de acceso',
  })) {
    const html = render({ screen: 'login', lang, nonce });
    assert.ok(html.includes(label));
    assert.match(html, /<section data-passkeys hidden>/);
    assert.match(html, /type="button"[^>]+data-passkey="login"/);
    assert.ok(html.indexOf(label) < html.indexOf('name="email"'));
    assert.match(html, /<script nonce="sample-nonce">/);
    assert.doesNotMatch(html, /data-passkey="add"|autocomplete="[^"]*webauthn"/);
  }
});

test('enrollment stays outside the grant form and management is confined to the profile', () => {
  const options = { lang: 'en', account, nonce };
  const consent = render({ ...options, screen: 'consent', client: 'Example' });
  assert.match(consent, /value="allow".*value="deny".*<\/form>.*<section data-passkeys/s);
  assert.match(consent, /type="button"[^>]+data-passkey="add"/);
  assert.doesNotMatch(consent, /data-passkey="delete"/);
  const profile = render({ ...options, screen: 'profile' });
  for (const action of ['add', 'rename', 'delete']) assert.ok(profile.includes('data-passkey="' + action + '"'));
  for (const screen of ['otp', 'alias']) assert.doesNotMatch(render({ ...options, screen }), /data-passkeys/);
});

test('no active controls without a valid script nonce', () => {
  for (const value of [undefined, '', '" onclick="test']) {
    assert.equal(passkeyView({ nonce: value, lang: 'en', screen: 'login' }), '');
  }
});

test('hosted passkey login takes the validated challenge from its page, never the address bar', () => {
  const hosted = { nonce, lang: 'it', screen: 'login', hosted: true, endpoint: '/api/passkey/' };
  const challenge = 'a'.repeat(43), flow = 'b'.repeat(43);
  assert.equal(passkeyView(hosted), '');
  assert.equal(passkeyView({ ...hosted, challenge, flow: 'invalid' }), '');
  const html = passkeyView({ ...hosted, challenge, flow });
  assert.ok(html.includes(JSON.stringify(challenge)) && html.includes(JSON.stringify(flow)));
  assert.doesNotMatch(html, /searchParams/);
});
