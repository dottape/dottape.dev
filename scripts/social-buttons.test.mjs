import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { render } from '../apps/auth/views/oauth-view.mjs';

const providers = ['google', 'apple'];
const logos = 'https://auth.dottape.dev/brands/';
const page = options => render({ screen: 'login', csrf: 'form-token', providers, ...options });

for (const [lang, login, signup, link] of [
  ['en', 'Sign in with', 'Sign up with', 'Connect'],
  ['it', 'Accedi con', 'Registrati con', 'Collega'],
  ['fr', 'Se connecter avec', 'S’inscrire avec', 'Associer'],
  ['es', 'Iniciar sesión con', 'Registrarse con', 'Vincular'],
]) {
  test(lang + ' branded provider forms keep login, registration and account linking distinct', () => {
    const html = page({ lang });
    assert.ok(html.includes('alt="">' + login + ' Google</button>'));
    assert.ok(html.includes('alt="">' + signup + ' Google</button>'));
    assert.ok(html.indexOf('value="login-google"') < html.indexOf('<details>'));
    const registration = page({ lang, signup: true });
    assert.ok(registration.indexOf('value="signup-apple"') < registration.indexOf('<details>'));
    for (const asset of ['google.svg', 'apple/sign-in-' + lang + '.png', 'apple/sign-up-' + lang + '.png']) {
      assert.ok(html.includes('src="' + logos + asset + '"'));
      assert.ok(readFileSync(new URL('../apps/auth/public/brands/' + asset, import.meta.url)).length);
    }
    assert.equal(html.match(/alt="[^"]+ Apple"/g)?.length, 2);
    const profile = page({ lang, screen: 'profile' });
    for (const id of providers) {
      assert.ok(profile.includes('src="' + logos + id + '.svg"'));
      assert.ok(profile.includes('value="link-' + id + '" aria-label="' + link + ' '));
    }
    for (const provider of providers) {
      for (const action of ['login', 'signup', 'link']) {
        const source = action === 'link' ? profile : html;
        const matching = source.match(/<form .*?<\/form>/gs).filter(form => form.includes('value="' + action + '-' + provider + '"'));
        assert.equal(matching.length, 1);
        assert.match(matching[0], /^<form method="post".*name="csrf" value="form-token"/);
      }
    }
  });
}

test('Italian account shows a linked Google identity alongside the Apple Account action', () => {
  const html = page({ lang: 'it', screen: 'profile', linked: ['google'] });
  assert.match(html, /google\.svg"[^>]*>Google<\/strong>.*Collegato/s);
  assert.match(html, /apple\.svg"[^>]*>Account Apple<\/strong>.*value="link-apple" aria-label="Collega Account Apple">Collega<\/button>/s);
  assert.doesNotMatch(html, /value="link-google"/);
  assert.doesNotMatch(html, /value="(?:login|signup)-apple"/);
});

test('linked methods keep their icons and status without offering a second link', () => {
  const html = page({ screen: 'profile', lang: 'en', linked: providers });
  assert.doesNotMatch(html, /value="link-/);
  assert.equal(html.match(/>Connected<\/span>/g)?.length, 2);
  for (const id of providers) {
    assert.ok(html.includes('src="' + logos + id + '.svg"'));
    assert.ok(readFileSync(new URL('../apps/auth/public/brands/' + id + '.svg', import.meta.url)).length);
  }
  for (const screen of ['login', 'profile']) {
    assert.doesNotMatch(page({ screen, providers: [] }), /value="(?:login|signup|link)-(?:google|apple)"|<img src="https:\/\/auth\.dottape\.dev\/brands\//);
  }
});

test('the UI Worker owns provider images and no account database or provider secrets', () => {
  const config = JSON.parse(readFileSync(new URL('../apps/auth/wrangler.jsonc', import.meta.url), 'utf8'));
  assert.equal(config.assets?.directory, './public');
  assert.equal(config.services.find(binding => binding.binding === 'ISSUER')?.service, 'dottape-docs');
  assert.equal(config.d1_databases, undefined);
  assert.equal(config.vars?.APPLE_PRIVATE_KEY, undefined);
});

test('all public privacy notices cover both identity providers and the private relay option', () => {
  for (const [dir, relay] of [['docs', 'private relay'], ['translations/it', 'inoltro privato'],
    ['translations/fr', 'relais privé'], ['translations/es', 'retransmisión privada']]) {
    const notice = readFileSync(new URL('../' + dir + '/privacy.md', import.meta.url), 'utf8');
    assert.ok(notice.split('\n').some(line => line.includes('Google') && line.includes('Apple') && line.includes(relay)), dir);
  }
});

test('stale profile instructions explain when linking requires another sign-in', () => {
  const html = page({ screen: 'profile', lang: 'it', linked: ['google'], nonce: 'nonce' });
  assert.match(html, /collegare un account/);
});
