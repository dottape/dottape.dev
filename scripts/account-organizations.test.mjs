import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { communityDB } from './helpers/community-db.mjs';
import { changeOrganization, expireOrganizationInvitations, organizations } from '../apps/api/community/organizations.mjs';
import { render } from '../apps/auth/views/oauth-view.mjs';
import { publicOrganization } from '../apps/api/community/organization-profiles.mjs';
import worker from '../apps/docs/worker.mjs';

const sql = name => readFileSync(new URL('../apps/docs/community/' + name + '.sql', import.meta.url), 'utf8');

function fixture(t) {
  const { db, DB } = communityDB(t);
  for (const migration of ['usernames', 'oauth-provider', 'oauth-preferences', 'oauth-community', 'oauth-desktop', 'oauth-developers']) {
    db.exec(sql(migration));
  }
  for (const id of ['founder', 'author', 'reader', 'guest']) {
    db.prepare(`INSERT INTO user(id,name,email,emailVerified,createdAt,updatedAt)
      VALUES (?,?,?,1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`).run(id, id, id + '@example.test');
  }
  db.exec("INSERT INTO community_usernames(account_id,username,claimed_at) VALUES ('founder','frnwtr',unixepoch())");
  db.exec(sql('oauth-organizations'));
  db.exec(sql('account-organizations'));
  db.exec(sql('account-organizations'));
  db.exec(sql('profile-links'));
  db.exec(sql('profile-links'));
  const load = user => organizations(DB, user);
  const act = (user, action, fields = {}) => changeOrganization(DB, user, { ...fields, action });
  async function create(user = 'author') {
    assert.ok(await act(user, 'create', { name: '<Radio & Co.>' }));
    return (await load(user)).groups[0].id;
  }
  async function join(group, user, inviter = 'author') {
    assert.ok(await act(inviter, 'invite', { group, email: user + '@Example.test' }));
    const invitation = (await load(user)).incoming[0].id;
    assert.ok(await act(user, 'accept', { invitation }));
    return (await load(user)).groups.find(g => g.id === group).membership;
  }
  return { db, DB, load, act, create, join };
}

test('a solo artist can also be a creator, publish explicitly and take the page offline', async t => {
  const { db, DB, act, load, create } = fixture(t);
  const types = ['creator', 'artist'];
  assert.equal(await act('author', 'create', { name: 'Solo', types: ['unknown'] }), false);
  assert.ok(await act('author', 'create', { name: 'Solo', types }));
  const [{ id: group, profile, role, members }] = (await load('author')).groups;
  assert.equal(role, 'owner');
  assert.equal(members.length, 1);
  assert.deepEqual(profile.types, ['artist', 'creator']);
  assert.equal(profile.published, false);
  const fields = { group, types, username: '@Example_Artist', bio: '<Solo artist>', contactEmail: 'press@example.test',
    website: 'https://example.test/artist' };
  const save = changes => act('author', 'saveProfile', { ...fields, ...changes });
  for (const invalid of [{ username: 'admin' }, { username: 'frnwtr' }, { username: '', published: 'yes' },
    { types: ['artist','artist'] }, { types: ['invalid'] }, { website: 'javascript:alert(1)' }, { contactEmail: 'invalid' }]) {
    assert.equal(await save(invalid), false);
  }
  assert.ok(await save());
  const page = (lang = '', method = 'GET') => worker.fetch(
    new Request('https://dottape.dev/' + lang + '@example_artist/', { method }), { DB });
  assert.equal((await page()).status, 404);
  assert.equal(await save({ username: 'something_else' }), false);
  const other = await create('reader');
  assert.equal(await act('reader', 'saveProfile', { ...fields, group: other }), false);
  assert.equal(db.prepare("INSERT INTO community_usernames(account_id,username,claimed_at) VALUES ('guest','example_artist',unixepoch())").run().changes, 0);
  assert.ok(await save({ published: 'yes' }));
  assert.deepEqual({ ...await publicOrganization(DB, 'example_artist') }, {
    name: 'Solo', username: 'example_artist', types: ['artist','creator'], verified: false,
    bio: fields.bio, contactEmail: fields.contactEmail, website: fields.website, logo: '',
  });
  assert.ok(await act('author', 'requestVerification', { group, proofUrl: 'https://private.example.test/proof' }));
  for (const locale of ['', 'it/', 'fr/', 'es/']) {
    const result = await page(locale);
    assert.equal(result.status, 200);
    assert.equal(result.headers.get('content-language'), locale.slice(0,2) || 'en');
    assert.equal(result.headers.get('cache-control'), 'no-store');
    const html = await result.text();
    assert.match(html, /&lt;Solo artist&gt;/);
    assert.match(html, /press@example.test/);
    assert.doesNotMatch(html, /private\.example|author@example|<Solo artist>/);
    assert.ok(!html.includes(group));
  }
  assert.equal(await (await page('', 'HEAD')).text(), '');
  assert.equal((await page('', 'POST')).status, 405);
  assert.ok(await save());
  assert.equal((await page()).status, 404);
});

test('the owner controls publication, verification is bound to the identity and ownership', async t => {
  const { db, DB, create, join, act, load } = fixture(t);
  const group = await create();
  const member = await join(group, 'reader');
  assert.ok(await act('author', 'role', { group, member, role: 'admin' }));
  const fields = { group, username: 'example_persona', types: ['artist'], published: 'yes' };
  const proof = { group, proofUrl: 'https://example.test/proof' };
  assert.ok(await act('author', 'saveProfile', { ...fields, published: '' }));
  assert.equal((await load('reader')).groups[0].profile, null);
  assert.equal(await act('author', 'requestVerification', proof), false);
  assert.equal(await act('reader', 'saveProfile', fields), false);
  assert.ok(await act('author', 'saveProfile', fields));
  assert.equal(await act('reader', 'requestVerification', proof), false);
  assert.equal(await act('author', 'requestVerification', { group, proofUrl: 'http://example.test' }), false);
  for (const [action, edit] of [['saveProfile', { ...fields, types: ['artist','label'] }],
    ['rename', { group, name: 'Updated' }], ['role', { group, member, role: 'owner' }]]) {
    assert.ok(await act('author', 'requestVerification', proof));
    assert.equal(await act('author', 'requestVerification', proof), false);
    db.exec("UPDATE organization_profiles SET verification='verified', verifiedAt=unixepoch() WHERE verification='pending'");
    assert.equal((await publicOrganization(DB, fields.username)).verified, true);
    assert.ok(await act('author', action, edit));
    assert.equal((await publicOrganization(DB, fields.username)).verified, false);
    assert.equal(db.prepare('SELECT proofUrl FROM organization_profiles').get().proofUrl, '');
  }
  assert.equal((await load('author')).groups[0].members.length, 2);
});

test('logo validation, preservation and removal for a creator', async t => {
  const { act, load, create } = fixture(t);
  const group = await create();
  const save = changes => act('author', 'saveProfile', { group, types: ['creator'], ...changes });
  const logo = () => load('author').then(data => data.groups[0].profile.logo);
  const png = bytes => new File([bytes], 'image.png', { type: 'image/png' });
  assert.equal(await save({ logo: png('<svg>' + ' '.repeat(60) + '</svg>') }), false);
  assert.equal(await save({ logo: png(new Uint8Array(128 * 1024 + 1)) }), false);
  const data = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0cUAAAAASUVORK5CYII=';
  assert.ok(await save({ logo: png(Buffer.from(data, 'base64')) }));
  assert.ok(await save({ bio: 'A new bio', logo: new File([], '') }));
  assert.equal(await logo(), 'data:image/png;base64,' + data);
  assert.ok(await save({ removeLogo: 'yes' }));
  assert.equal(await logo(), '');
});

test('scheduled cleanup purges only expired invitations to account-managed groups', async t => {
  const { db, DB, act, create } = fixture(t);
  const group = await create();
  for (const address of ['guest','reader']) {
    assert.ok(await act('author','invite',{group,email:address+'@example.test'}));
  }
  db.exec(`UPDATE invitation SET expiresAt='2000-01-01T00:00:00.000Z' WHERE email='guest@example.test';
    INSERT INTO invitation SELECT 'reserved','dottape',email,role,status,expiresAt,createdAt,'founder'
    FROM invitation WHERE email='guest@example.test'`);
  assert.equal((await expireOrganizationInvitations(DB)).meta.changes,1);
  assert.ok(db.prepare("SELECT 1 FROM invitation WHERE id='reserved'").get());
  assert.equal((await expireOrganizationInvitations(DB)).meta.changes,0);
});

test('a provider-supplied email never becomes the display name for a member or inviter', async t => {
  const { db, load, act, create, join } = fixture(t);
  const group = await create();
  db.exec("UPDATE user SET name = email WHERE id='author'");
  await act('author', 'invite', { group, email: 'guest@example.test' });
  assert.equal((await load('guest')).incoming[0].inviter, null);
  await join(group, 'reader');
  assert.doesNotMatch(JSON.stringify(await load('reader')), /author@example/);
});

test('management never exposes client owners, including to a first-party owner', async t => {
  const { db, load, act, create } = fixture(t);
  assert.deepEqual(await load('founder'), { groups: [], incoming: [] });
  assert.equal(await act('founder', 'create', { name: '  ' }), false);
  assert.equal(await act('author', 'create', { name: 'a'.repeat(81) }), false);
  assert.throws(() => db.exec("INSERT INTO account_organizations VALUES ('dottape')"));
  const unmanaged = crypto.randomUUID();
  db.prepare("INSERT INTO organization VALUES (?, 'Protected', 'protected', NULL, CURRENT_TIMESTAMP, NULL)").run(unmanaged);
  db.prepare("INSERT INTO member VALUES (?, ?, 'founder', 'owner', CURRENT_TIMESTAMP)").run(crypto.randomUUID(), unmanaged);
  for (const group of ['dottape', 'unstream', unmanaged]) {
    assert.equal(await act('founder', 'rename', { group, name: 'Changed' }), false);
    assert.equal(await act('founder', 'invite', { group, email: 'reader@example.test' }), false);
    assert.equal(await act('founder', 'delete', { group, confirm: 'yes' }), false);
  }
  const group = await create('founder');
  assert.equal((await load('founder')).groups.length, 1);
  assert.equal(await act('founder', 'delete', { group }), false);
  assert.equal(await act('founder', 'delete', { group, confirm: 'yes' }), true);
  assert.equal((await load('founder')).groups.length, 0);
  assert.equal(db.prepare('SELECT count(*) n FROM organization').get().n, 3);
});

test('inbox uses the current verified address, single redemption, cancellation, decline and expiry', async t => {
  const { db, load, act, create } = fixture(t);
  const group = await create();
  const invite = () => act('author', 'invite', { group, email: 'Reader@EXAMPLE.test', role: 'owner' });
  assert.equal(await act('author', 'invite', { group, email: 'bad' }), false);
  assert.equal(await invite(), true);
  assert.equal(await invite(), false);
  const invitation = (await load('reader')).incoming[0].id;
  assert.equal(await act('guest', 'decline', { invitation }), false);
  assert.equal(await act('guest', 'accept', { invitation }), false);
  assert.equal(await act('guest', 'cancel', { group, invitation }), false);
  db.exec("UPDATE user SET emailVerified = 0 WHERE id = 'reader'");
  assert.equal(await act('reader', 'accept', { invitation }), false);
  db.exec("UPDATE user SET emailVerified = 1 WHERE id = 'reader'");
  assert.equal(await act('reader', 'decline', { invitation }), true);
  assert.equal(await act('reader', 'accept', { invitation }), false);
  await invite();
  const next = (await load('reader')).incoming[0].id;
  assert.equal(await act('author', 'cancel', { group, invitation: next }), true);
  assert.equal(await act('reader', 'accept', { invitation: next }), false);
  await invite();
  const expired = (await load('reader')).incoming[0].id;
  db.exec("UPDATE invitation SET expiresAt = '2000-01-01T00:00:00.000Z'");
  assert.equal((await load('reader')).incoming.length, 0);
  assert.equal(await act('reader', 'accept', { invitation: expired }), false);
  assert.equal(await invite(), true);
  const current = (await load('reader')).incoming[0].id;
  assert.equal(await act('reader', 'accept', { invitation: current, role: 'owner' }), true);
  assert.equal((await load('reader')).groups[0].role, 'member');
  assert.equal(await act('reader', 'accept', { invitation: current }), false);
  assert.equal((await load('author')).groups[0].pending.length, 0);
});

test('invites neither disclose membership by address nor survive a removal', async t => {
  const { act, load, create, join } = fixture(t);
  const group = await create();
  const member = await join(group, 'reader');
  for (const email of ['reader@example.test', 'guest@example.test', 'unregistered@example.test']) {
    assert.equal(await act('author', 'invite', { group, email }), true);
  }
  assert.equal((await load('author')).groups[0].pending.length, 3);
  assert.equal((await load('reader')).incoming.length, 0);
  assert.equal(await act('author', 'remove', { group, member }), true);
  assert.equal((await load('reader')).incoming.length, 0);
  assert.equal((await load('author')).groups[0].pending.length, 2);
});

test('role changes, leave and removal preserve an owner and revoke staff invitations', async t => {
  const { act, load, create, join } = fixture(t);
  const group = await create();
  const owner = (await load('author')).groups[0].membership;
  const member = await join(group, 'reader');
  const role = (user, id, value) => act(user, 'role', { group, member: id, role: value });
  assert.equal(await act('reader', 'leave', { group, member: owner }), false);
  assert.equal(await act('author', 'leave', { group, member: owner }), false);
  assert.equal(await role('author', owner, 'admin'), false);
  assert.equal(await role('reader', member, 'owner'), false);
  assert.equal(await role('author', member, 'manager'), false);
  assert.equal(await act('reader', 'rename', { group, name: 'Mine' }), false);
  assert.equal(await act('reader', 'invite', { group, email: 'guest@example.test' }), false);
  assert.equal(await role('author', member, 'admin'), true);
  assert.equal(await act('reader', 'rename', { group, name: 'Studio' }), true);
  assert.equal(await act('reader', 'delete', { group, confirm: 'yes' }), false);
  assert.equal(await act('reader', 'remove', { group, member: owner }), false);
  assert.equal(await act('reader', 'invite', { group, email: 'guest@example.test' }), true);
  assert.equal(await role('author', member, 'member'), true);
  assert.equal((await load('guest')).incoming.length, 0);
  assert.equal(await role('author', member, 'admin'), true);
  const guest = await join(group, 'guest', 'reader');
  assert.equal(await act('reader', 'remove', { group, member: guest }), true);
  assert.notEqual(await join(group, 'guest'), guest);
  assert.equal(await role('author', member, 'owner'), true);
  assert.equal(await act('author', 'leave', { group, member: owner }), true);
  assert.equal(await act('reader', 'leave', { group, member }), false);
  assert.equal(await act('author', 'rename', { group, name: 'Stale' }), false);
  assert.equal(await act('reader', 'delete', { group, confirm: 'yes' }), true);
  assert.equal((await load('guest')).groups.length, 0);
});

test('account pages escape names and keep member and invite addresses out of basic member views', async t => {
  const { create, act, join, load } = fixture(t);
  const group = await create();
  await join(group, 'reader');
  await act('author', 'invite', { group, email: 'guest@example.test' });
  for (const lang of ['en', 'fr', 'es', 'it']) {
    const page = user => load(user).then(organizationData => render({ lang, organizationData, screen: 'organizations', csrf: 'abc' }));
    const reader = await page('reader');
    assert.match(reader, /&lt;Radio &amp; Co.&gt;/);
    assert.doesNotMatch(reader, /@example\.test|value="(?:invite|delete|role|remove|cancel)"|<Radio|undefined/);
    const owner = await page('author');
    assert.match(owner, /guest@example\.test/);
    assert.doesNotMatch(owner, /reader@example\.test/);
    assert.match(await page('guest'), /value="accept"/);
  }
});
