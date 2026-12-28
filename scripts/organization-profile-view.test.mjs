import test from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'parse5';
import { render } from '../apps/auth/views/oauth-view.mjs';
import { renderOrganizationProfile } from '../apps/auth/views/organization-profile.mjs';
import { organizationTypes } from '../apps/shared/organization-types.mjs';

const profile = {
  username: 'night_radio', name: 'Night & Day', types: ['artist', 'creator', 'radio'],
  bio: 'A short story.\nA second line.', contactEmail: 'desk@example.test',
  website: 'https://example.test/desk?a=1&b=2', logo: 'data:image/png;base64,AAAA',
  published: true, verification: 'none',
};
const labels = {
  en: ['Artist', 'Creator', 'Verified organization'],
  it: ['Artista', 'Creator', 'Organizzazione verificata'],
  es: ['Artista', 'Creador', 'Organización verificada'],
  fr: ['Artiste', 'Créateur', 'Organisation vérifiée'],
};

function account(role, profile, lang = 'en') {
  const group = { id: 'group-1', name: 'Group 1', role, profile, membership: 'current',
    members: [{ id: 'current', name: 'Alias', role }], pending: [] };
  return render({ screen: 'organizations', csrf: 'sample-token', lang,
    organizationData: { incoming: [], groups: [group] } });
}

function elements(root, tag) {
  return [...(root.tagName === tag ? [root] : []), ...(root.childNodes ?? []).flatMap(node => elements(node, tag))];
}
const attr = (node, key) => node.attrs.find(a => a.name === key)?.value;
const inputs = (node, name) => elements(node, 'input').filter(i => attr(i, 'name') === name);

test('owners can publish a profile or create a solo organization with any of the twelve types', () => {
  assert.equal(organizationTypes.length, 12);
  for (const [lang, [artist, creator]] of Object.entries(labels)) {
    const html = account('owner', profile, lang);
    const forms = elements(parse(html), 'form');
    const saves = forms.filter(f => attr(f, 'enctype') === 'multipart/form-data');
    assert.equal(saves.length, 1);
    const save = saves[0];
    const create = forms.find(f => elements(f, 'button').some(b => attr(b, 'value') === 'create'));
    for (const form of [create, save]) {
      assert.deepEqual(inputs(form, 'types').map(c => attr(c, 'value')), organizationTypes);
      assert.equal(attr(inputs(form, 'csrf')[0], 'value'), 'sample-token');
    }
    assert.ok(html.includes('> ' + artist + '</label>'));
    assert.ok(html.includes('> ' + creator + '</label>'));
    assert.equal(attr(inputs(save, 'group')[0], 'value'), 'group-1');
    assert.equal(attr(inputs(save, 'action')[0], 'value'), 'saveProfile');
    assert.equal(attr(inputs(save, 'username')[0], 'readonly'), '');
    assert.equal(attr(inputs(save, 'published')[0], 'checked'), '');
    assert.equal(attr(inputs(save, 'logo')[0], 'accept'), 'image/png,image/jpeg');
    assert.equal(attr(inputs(save, 'removeLogo')[0], 'value'), 'yes');
    assert.equal(attr(elements(save, 'textarea')[0], 'maxlength'), '1000');
    assert.deepEqual(inputs(save, 'types').filter(i => attr(i, 'checked') === '').map(i => attr(i, 'value')), profile.types);
    const proof = forms.find(f => inputs(f, 'proofUrl').length);
    assert.equal(attr(proof, 'enctype'), undefined);
    assert.equal(attr(inputs(proof, 'group')[0], 'value'), 'group-1');
    assert.equal(attr(elements(proof, 'button')[0], 'value'), 'requestVerification');
    assert.match(html, /href="https:\/\/developers\.dottape\.dev\/apps\/"/);
    assert.doesNotMatch(html, /undefined|<script/);
  }
});

test('a draft may omit the username and never publishes on first save by default', () => {
  for (const data of [null, { username: '', types: ['creator'], published: false }]) {
    const html = account('owner', data);
    const form = elements(parse(html), 'form').find(f => attr(f, 'enctype'));
    const username = inputs(form, 'username')[0];
    assert.equal(attr(username, 'value'), '');
    assert.equal(attr(username, 'required'), undefined);
    assert.equal(attr(username, 'readonly'), undefined);
    assert.equal(attr(inputs(form, 'published')[0], 'checked'), undefined);
    assert.doesNotMatch(html, /requestVerification|proofUrl|removeLogo|dottape.dev\/@|undefined/);
  }
  for (const verification of ['pending', 'verified']) {
    assert.doesNotMatch(account('owner', { ...profile, verification }), /requestVerification|proofUrl/);
  }
  assert.match(account('owner', { ...profile, verification: 'rejected' }), /requestVerification/);
});

test('non-owners only get links to published profiles, never private fields or review controls', () => {
  for (const role of ['member', 'admin']) {
    const hidden = account(role, { ...profile, published: false });
    assert.doesNotMatch(hidden, /night_radio|desk@example|saveProfile|requestVerification|proofUrl|A short story/);
    const visible = account(role, profile, 'it');
    assert.match(visible, /href="https:\/\/dottape.dev\/it\/@night_radio\/"/);
    assert.doesNotMatch(visible, /desk@example|saveProfile|requestVerification|proofUrl|A short story/);
  }
});

test('public organization pages have localized metadata and expose only approved fields', () => {
  for (const [lang, [artist, creator, verified]] of Object.entries(labels)) {
    const url = 'https://dottape.dev/' + (lang === 'en' ? '' : lang + '/') + '@night_radio/';
    const html = renderOrganizationProfile({ ...profile, verified: true, proofUrl: 'https://evidence.example/',
      members: ['person-private'], internalId: 'private-id' }, lang, '');
    assert.ok(html.includes('<html lang="' + lang + '">'));
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.equal(elements(parse(html), 'link').filter(n => attr(n, 'rel') === 'alternate').length, 5);
    assert.match(html, /<h1 itemprop="name">Night &amp; Day<\/h1>/);
    assert.match(html, /href="https:\/\/example.test\/desk\?a=1&amp;b=2"/);
    assert.match(html, /href="mailto:desk@example.test"/);
    const tagged = renderOrganizationProfile({ ...profile, contactEmail: 'desk+%40@example.test' }, lang);
    assert.match(tagged, /href="mailto:desk%2B%2540@example.test"/);
    assert.ok(html.includes(artist + ' · ' + creator));
    assert.ok(html.includes(verified));
    assert.doesNotMatch(html, /undefined|private-id|person-private|evidence.example|<script|<iframe/);
    assert.equal(renderOrganizationProfile({ ...profile, verified: false }, lang, '').includes(verified), false);
  }
});

test('all fields are escaped and unsupported images, contacts and links stay inert', () => {
  const unsafe = { ...profile, name: '<img src=x>', website: 'javascript:alert(1)',
    contactEmail: 'a@example.test\r\nBcc:spam@example.test', logo: 'https://cdn.example/track.jpg',
    bio: '</textarea><script>alert(1)</script>"' };
  const page = renderOrganizationProfile(unsafe, 'unsupported', '</style><script>');
  assert.doesNotMatch(page, /<img|<script|href="(?:javascript|mailto):|cdn.example/);
  assert.match(page, /<html lang="en">/);
  assert.doesNotMatch(account('owner', unsafe), /<script|cdn.example/);
});
