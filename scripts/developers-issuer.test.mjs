import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import { communityDB } from './helpers/community-db.mjs';
import { identityPage } from '../apps/api/community/identity-page.mjs';
import { communityActive, communityExchange, developersActive, developersExchange, developersOrganizations, developersOwned, developersTester, oauthExchange,
  studioActive, studioExchange } from '../apps/api/community/oauth.mjs';

const issuer = 'https://auth.dottape.dev';
const account = 'https://account.dottape.dev';
const portal = 'https://developers.dottape.dev';
const client = 'developers-web';
const ip = '192.0.2.34';
const random = () => randomBytes(32).toString('base64url');

function fixture(t, app = { client, portal }) {
  const { db, DB } = communityDB(t);
  for (const migration of ['oauth-provider', 'oauth-preferences', 'oauth-community', 'usernames', 'passkeys',
    'oauth-developers', 'oauth-developers', ...(app.client === 'studio-web' ? ['oauth-studio', 'oauth-studio'] : [])]) {
    db.exec(readFileSync(new URL('../apps/docs/community/' + migration + '.sql', import.meta.url), 'utf8'));
  }
  const mail = [];
  const env = { DB, BETTER_AUTH_SECRET: random(), COMMUNITY_PILOT_RFC: '0006',
    LOGIN_MAIL: { async sendLoginCode(to, code) { mail.push({ to, code }); return true; } } };
  const jars = new Map([[issuer, new Map()], [account, new Map()]]);
  const verifier = random(), state = random();
  const authorize = (changes = {}) => issuer + '/oauth/authorize?' + new URLSearchParams({
    response_type: 'code', client_id: app.client, redirect_uri: app.portal + '/account/return', scope: 'profile', state,
    code_challenge_method: 'S256', code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    ...changes,
  });

  async function visit(url, fields) {
    for (let hop = 0; hop < 12; hop++) {
      const origin = new URL(url).origin;
      const cookies = jars.get(origin);
      assert.ok(cookies);
      const headers = { 'cf-connecting-ip': ip, 'accept-language': 'en', accept: 'text/html',
        cookie: [...cookies].map(([key, value]) => key + '=' + value).join('; ') };
      if (fields) headers.origin = fields.token ? issuer : origin;
      const response = await identityPage(new Request(url, { method: fields ? 'POST' : 'GET', headers,
        body: fields ? new URLSearchParams(fields) : undefined }), env);
      for (const header of response.headers.getSetCookie()) {
        assert.doesNotMatch(header, /;\s*domain=/i);
        const [key, value] = header.split(';')[0].split(/=(.*)/);
        if (!value || /;\s*max-age=0/i.test(header)) cookies.delete(key);
        else cookies.set(key, value);
      }
      if (![302, 303].includes(response.status)) {
        const html = await response.text();
        const token = html.match(/name="token" value="([^"]+)"/)?.[1];
        if (!token) return { url, status: response.status, html };
        assert.equal(origin, issuer);
        assert.ok(html.includes('action="' + account + '/"'));
        url = account + '/';
        fields = { token };
        continue;
      }
      const target = new URL(response.headers.get('location'), url);
      if (target.origin === app.portal) {
        assert.equal(target.pathname, '/account/return');
        assert.equal(target.searchParams.get('iss'), issuer);
        assert.equal(target.searchParams.get('state'), state);
        assert.ok([...target.searchParams.keys()].every(k => ['code', 'state', 'iss', 'error'].includes(k)));
        return target.searchParams;
      }
      url = target.href;
      fields = undefined;
    }
    assert.fail('Unexpected redirect loop');
  }

  function submit(page, action, fields = {}) {
    assert.equal(page.status, 200);
    const csrf = page.html.match(/name="csrf" value="([^"]+)"/)?.[1];
    assert.ok(csrf);
    return visit(page.url, { action, csrf, ...fields });
  }

  async function consent() {
    const email = 'builder@example.test';
    const login = await visit(authorize());
    const otp = await submit(login, 'send', { email });
    const { code } = mail[0];
    const name = await submit(otp, 'verify', { email, code });
    return submit(name, 'register', { email, code, alias: 'Local builder' });
  }
  async function grant(page) {
    const callback = await submit(page, 'allow');
    assert.ok(callback.get('code'));
    return { code: callback.get('code'), verifier };
  }
  return { db, env, mail, visit, submit, authorize, consent, grant };
}

test('Studio gets a separate revocable grant and a stable subject without profile fields', async t => {
  const app = { client: 'studio-web', portal: 'https://studio.dottape.dev' };
  const { db, env, visit, authorize, consent, submit, grant } = fixture(t, app);
  for (const change of [{ client_id: client }, { redirect_uri: portal + '/account/return' }, { resource: portal },
    { scope: 'profile community:read community:write' }, { code_challenge_method: 'plain' }]) {
    assert.equal((await visit(authorize(change))).status, 400);
  }
  const page = await consent();
  assert.match(page.html, /DotTape Studio/);
  assert.match(page.html, /identifier unique to Studio/);
  assert.doesNotMatch(page.html, /verified email address|Unstream board|public display name/);
  assert.equal((await submit(page, 'deny')).get('error'), 'access_denied');
  assert.equal(await developersExchange(env, await grant(await visit(authorize())), ip), null);
  const input = await grant(await visit(authorize()));
  assert.equal((await oauthExchange(env, 'token', { client_id: app.client, code: input.code }, ip)).status, 400);
  const proof = await studioExchange(env, input, ip);
  assert.deepEqual(Object.keys(proof).sort(), ['grantId', 'issuer', 'subject']);
  assert.equal(proof.issuer, issuer);
  const row = db.prepare('SELECT userId, resources, scopes FROM oauthAccessToken WHERE id=?').get(proof.grantId);
  assert.deepEqual(JSON.parse(row.resources), [app.portal]);
  assert.deepEqual(JSON.parse(row.scopes), ['profile']);
  assert.notEqual(proof.subject, row.userId);
  assert.notEqual(proof.subject, createHash('sha256').update(portal + '/' + row.userId).digest('base64url'));
  assert.equal(await studioActive(env, proof), true);
  assert.equal(await developersActive(env, proof), false);
  assert.equal(await communityActive(env, { ...proof, subject: row.userId }), false);
  assert.equal(await studioActive(env, { ...proof, subject: random() }), false);
  db.exec("UPDATE oauthClient SET disabled=1 WHERE clientId='studio-web'");
  assert.equal(await studioActive(env, proof), false);
  db.exec("UPDATE oauthClient SET disabled=0 WHERE clientId='studio-web'");
  const profile = await visit(account + '/');
  assert.match(profile.html, /name="client_id" value="studio-web"/);
  await submit(profile, 'revoke', { client_id: app.client });
  assert.equal(await studioActive(env, proof), false);
  const renewed = await studioExchange(env, await grant(await visit(authorize())), ip);
  assert.equal(renewed.subject, proof.subject);
  assert.equal(await studioActive(env, proof), false);
  assert.equal(await studioActive(env, renewed), true);
  db.exec("DELETE FROM oauthConsent WHERE clientId='studio-web'");
  assert.equal(await studioActive(env, renewed), false);
  assert.ok(db.prepare('SELECT account FROM studio_owners WHERE subject=?').get(proof.subject).account);
  db.prepare('DELETE FROM "user" WHERE id IN (SELECT account FROM studio_owners WHERE subject=?)').run(proof.subject);
  assert.equal(db.prepare('SELECT account FROM studio_owners WHERE subject=?').get(proof.subject).account, null);
});

test('developer consent yields a profile-only private grant, with no email or bearer token', async t => {
  const { env, db, mail, visit, authorize, consent, grant } = fixture(t);
  const page = await consent();
  assert.equal(page.url, issuer + '/consent');
  assert.match(page.html, /DotTape Developers/);
  assert.doesNotMatch(page.html, /verified email address|Unstream board|unstream:preferences/);
  const input = await grant(page);
  assert.equal((await oauthExchange(env, 'token', { client_id: client, code: input.code }, ip)).status, 400);
  const proof = await developersExchange(env, input, ip);
  assert.deepEqual(Object.keys(proof).sort(), ['alias', 'grantId', 'issuer', 'subject']);
  assert.equal(proof.issuer, issuer);
  assert.equal(proof.alias, 'Local builder');
  assert.deepEqual(await developersOwned(env, proof), []);
  assert.match(proof.subject, /^[A-Za-z0-9_-]{43}$/);
  const row = db.prepare('SELECT userId, clientId, resources, scopes FROM oauthAccessToken WHERE id = ?').get(proof.grantId);
  assert.notEqual(proof.subject, row.userId);
  assert.equal(row.clientId, client);
  assert.deepEqual(JSON.parse(row.resources), [portal]);
  assert.deepEqual(JSON.parse(row.scopes), ['profile']);
  assert.equal(await developersActive(env, proof), true);
  assert.equal(await developersActive(env, { ...proof, subject: random() }), false);
  assert.equal(await communityActive(env, { grantId: proof.grantId, subject: row.userId }), false);
  const again = await developersExchange(env, await grant(await visit(authorize())), ip);
  assert.equal(again.subject, proof.subject);
  assert.equal(mail.length, 1);
  assert.equal(await developersExchange(env, input, ip), null);
  assert.equal(await developersActive(env, proof), false);
});

test('developer web login rejects other audiences, scopes, redirects and PKCE methods', async t => {
  const { visit, authorize, mail } = fixture(t);
  for (const change of [{ client_id: 'community-web' }, { redirect_uri: portal + '/account/return/extra' },
    { redirect_uri: 'https://community.dottape.dev/account/return' }, { resource: portal },
    { scope: 'profile community:read community:write' }, { code_challenge_method: 'plain' }]) {
    assert.equal((await visit(authorize(change))).status, 400);
  }
  assert.equal(mail.length, 0);
});

test('developer codes require the same verifier and cannot be exchanged by Community', async t => {
  const { env, visit, authorize, consent, grant } = fixture(t);
  const first = await grant(await consent());
  assert.equal(await communityExchange(env, first, ip), null);
  const second = await grant(await visit(authorize()));
  assert.equal(await developersExchange(env, { ...second, verifier: random() }, ip), null);
});

test('denial and grant revocation block the portal even with an existing issuer session', async t => {
  const { env, db, visit, submit, authorize, consent, grant } = fixture(t);
  const denied = await submit(await consent(), 'deny');
  assert.equal(denied.get('error'), 'access_denied');
  assert.equal(denied.has('code'), false);
  const proof = await developersExchange(env, await grant(await visit(authorize())), ip);
  assert.equal(await developersActive(env, proof), true);
  db.prepare('UPDATE oauthClient SET disabled = 1 WHERE clientId = ?').run(client);
  assert.equal(await developersActive(env, proof), false);
  db.prepare('UPDATE oauthClient SET disabled = 0 WHERE clientId = ?').run(client);
  db.prepare('DELETE FROM oauthConsent WHERE clientId = ?').run(client);
  assert.equal(await developersActive(env, proof), false);
});

test('a developer grant requires a verified account and can be revoked in the account', async t => {
  const { env, db, visit, submit, consent, grant, authorize } = fixture(t);
  const proof = await developersExchange(env, await grant(await consent()), ip);
  db.prepare('UPDATE user SET emailVerified = 0').run();
  assert.equal(await developersActive(env, proof), false);
  db.prepare('UPDATE user SET emailVerified = 1').run();
  assert.equal(await developersActive(env, proof), true);
  const profile = await visit(account + '/');
  assert.match(profile.html, /name="client_id" value="developers-web"/);
  const updated = await submit(profile, 'revoke', { client_id: client });
  assert.doesNotMatch(updated.html, /name="client_id" value="developers-web"/);
  assert.equal(await developersActive(env, proof), false);
  const renewed = await developersExchange(env, await grant(await visit(authorize())), ip);
  assert.equal(renewed.subject, proof.subject);
  assert.equal(await developersActive(env, proof), false);
  assert.equal(await developersActive(env, renewed), true);
  db.prepare('UPDATE oauthAccessToken SET expiresAt = ? WHERE id = ?').run(new Date(0).toISOString(), renewed.grantId);
  assert.equal(await developersActive(env, renewed), false);
});

test('the private ownership list follows live membership, client status and grant revocation', async t => {
  const { db, env, consent, grant, visit, authorize } = fixture(t);
  const proof = await developersExchange(env, await grant(await consent()), ip);
  db.exec(`INSERT INTO community_usernames (account_id, username, claimed_at)
    SELECT id, 'frnwtr', unixepoch() FROM user`);
  for (const migration of ['oauth-desktop', 'oauth-organizations']) {
    db.exec(readFileSync(new URL('../apps/docs/community/' + migration + '.sql', import.meta.url), 'utf8'));
  }
  const apps = await developersOwned(env, proof);
  assert.deepEqual(apps.slice(0, 7).map(app => app.clientId), ['community-web', 'developers-web', 'unstream-android',
    'unstream-ios', 'unstream-linux', 'unstream-macos', 'unstream-windows']);
  assert.deepEqual(apps[1], { name: 'DotTape Developers', organization: 'dottape', clientId: client,
    enabled: true, callback: portal + '/account/return' });
  assert.equal(apps.length, 8);
  assert.deepEqual(apps[7], { name: 'Unstream Web', organization: 'unstream', clientId: null,
    enabled: true, callback: 'https://unstream.app/' });
  assert.ok(apps.slice(2).every(app => app.organization === 'unstream'));
  assert.deepEqual(await developersOwned(env, { ...proof, subject: random() }), []);
  assert.deepEqual(await developersOwned(env, { ...proof, grantId: random() }), []);
  db.exec("UPDATE member SET role='member' WHERE organizationId='unstream'");
  assert.deepEqual(await developersOwned(env, proof), apps.slice(0, 2));
  db.exec("UPDATE member SET role='owner'; UPDATE oauthClient SET disabled=1 WHERE clientId='unstream-ios'");
  assert.equal((await developersOwned(env, proof)).find(app => app.clientId === 'unstream-ios').enabled, false);
  const renewed = await developersExchange(env, await grant(await visit(authorize())), ip);
  assert.equal(renewed.subject, proof.subject);
  db.prepare('UPDATE oauthAccessToken SET revoked=CURRENT_TIMESTAMP WHERE id=?').run(proof.grantId);
  assert.deepEqual(await developersOwned(env, proof), []);
  assert.equal((await developersOwned(env, renewed)).length, 8);
  db.exec("UPDATE organization SET metadata=NULL WHERE slug='unstream'");
  assert.equal((await developersOwned(env, renewed)).length, 7);
  db.exec('UPDATE user SET emailVerified=0');
  assert.deepEqual(await developersOwned(env, renewed), []);
});

test('private tester resolution is exact, verified and subject to live grant revocation', async t => {
  const { db, env, consent, grant } = fixture(t);
  const proof = await developersExchange(env, await grant(await consent()), ip);
  db.exec(`INSERT INTO community_usernames(account_id,username,claimed_at) SELECT id,'builder',unixepoch() FROM user;
    INSERT INTO user(id,name,email,emailVerified,createdAt,updatedAt) VALUES ('other','Tester','other@example.test',0,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
    INSERT INTO community_usernames(account_id,username,claimed_at) VALUES ('other','tester',unixepoch());`);
  const lookup = username => developersTester(env, {...proof,username});
  for (const invalid of ['tester','test','Builder','builder%','unknown','other@example.test',null]) {
    assert.equal(await lookup(invalid),null);
  }
  assert.equal(await lookup('builder'),proof.subject);
  db.exec("UPDATE user SET emailVerified=1 WHERE id='other'");
  assert.equal(await lookup('tester'),createHash('sha256').update(portal + '/other').digest('base64url'));
  db.exec("UPDATE oauthAccessToken SET revoked=CURRENT_TIMESTAMP");
  assert.equal(await lookup('tester'),null);
});

test('private organization projection excludes OAuth owners, addresses and cross-client identities', async t => {
  const { db, env, consent, grant } = fixture(t);
  const proof = await developersExchange(env, await grant(await consent()), ip);
  db.exec("INSERT INTO community_usernames (account_id, username, claimed_at) SELECT id, 'frnwtr', unixepoch() FROM user");
  for (const migration of ['oauth-desktop','oauth-organizations','account-organizations']) {
    db.exec(readFileSync(new URL('../apps/docs/community/' + migration + '.sql', import.meta.url), 'utf8'));
  }
  const get = changes => developersOrganizations(env, { ...proof, clientId:'reader', ...changes });
  assert.deepEqual(await get(), []);
  db.exec(`INSERT INTO organization(id,name,slug,createdAt) VALUES ('private-id','Demo Press','demo',CURRENT_TIMESTAMP);
    INSERT INTO account_organizations VALUES ('private-id');
    INSERT INTO member SELECT 'private-member','private-id',id,'owner',CURRENT_TIMESTAMP FROM user;
    INSERT INTO user(id,name,email,emailVerified,createdAt,updatedAt) VALUES
      ('private-author','Confidential','author@example.test',1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
    INSERT INTO member VALUES ('private-other','private-id','private-author','member',CURRENT_TIMESTAMP)`);
  const [first] = await get();
  assert.equal(first.name, 'Demo Press');
  assert.equal(first.role,'owner');
  assert.equal(first.members, undefined);
  db.exec(`INSERT INTO organization_profiles(organizationId,username,types,revision,bio,contactEmail)
    VALUES ('private-id','artist_name','["artist","creator"]','revision','Secret','contact@example.test')`);
  assert.equal((await get({ profiles: true }))[0].publicProfile, undefined);
  db.exec("UPDATE organization_profiles SET published=1");
  db.exec("UPDATE organization_profiles SET verification='verified',verifiedAt=unixepoch()");
  assert.equal((await get())[0].publicProfile, undefined);
  assert.deepEqual((await get({ profiles: true }))[0].publicProfile, {
    username: 'artist_name', types: ['artist','creator'], verified: true,
  });
  db.exec("UPDATE organization_profiles SET published=0");
  assert.equal((await get({ profiles: true }))[0].publicProfile, undefined);
  const [second] = await get({clientId:'other'});
  assert.notEqual(first.id, second.id);
  assert.notEqual(first.selection, second.selection);
  const view = () => get({rosters:[first.selection]});
  const [withMembers] = await view();
  assert.deepEqual(withMembers.members.map(m => m.role), ['owner', 'member']);
  assert.doesNotMatch(JSON.stringify(withMembers), /private-|Confidential|@example/);
  const [different] = await get({clientId:'other',rosters:[second.selection]});
  assert.notEqual(different.members[0].id, withMembers.members[0].id);
  db.exec("UPDATE member SET role='member' WHERE id='private-member'");
  assert.equal((await view())[0].members,undefined);
  assert.equal(await get({subject:random()}),null);
  assert.equal(await get({clientId:'studio-web'}),null);
  db.exec("DELETE FROM oauthConsent WHERE clientId='developers-web'");
  assert.equal(await get(),null);
});
