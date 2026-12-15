import test from 'node:test';
import assert from 'node:assert/strict';
import { botToken } from '../apps/docs/community/github-app.mjs';
import { mirrors } from '../apps/docs/community/topics.mjs';
import { syncMirror } from '../apps/docs/community/providers.mjs';
import { pullDiscussion } from '../apps/docs/community/import.mjs';
import { communityDB } from './helpers/community-db.mjs';

const keys = await crypto.subtle.generateKey({
  name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]),
}, true, ['sign', 'verify']);
const der = Buffer.from(await crypto.subtle.exportKey('pkcs8', keys.privateKey)).toString('base64');
const app = {
  GITHUB_APP_ID: '123', GITHUB_INSTALLATION_ID: '456',
  GITHUB_PRIVATE_KEY: '-----BEGIN PRIVATE KEY-----\n' + der + '\n-----END PRIVATE KEY-----\n',
};
const grant = {
  token: 'installation-test', expires_at: new Date(Date.now() + 3600000).toISOString(),
  permissions: { discussions: 'write' }, repositories: [{ full_name: 'dottape/dottape.dev' }],
};

test('GitHub App · signed scoped grants power import and bot publication', async t => {
  const { db, DB } = communityDB(t);
  const env = { ...app, DB, GITHUB_DISCUSSION_ID_0006: 'six', GITHUB_DISCUSSION_ID_0007: 'seven', OPENAI_API_KEY: 'mock' };
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const body = JSON.parse(init.body);
    assert.equal(init.redirect, 'manual');
    assert.equal(init.method, 'POST');
    if (url === 'https://api.github.com/app/installations/456/access_tokens') {
      requests.push('grant');
      assert.deepEqual(body, { repositories: ['dottape.dev'], permissions: { discussions: 'write' } });
      const [header, claims, signature] = init.headers.Authorization.slice(7).split('.');
      assert.equal(JSON.parse(Buffer.from(header, 'base64url')).alg, 'RS256');
      const { iss, iat, exp } = JSON.parse(Buffer.from(claims, 'base64url'));
      assert.equal(iss, '123');
      assert.equal(exp - iat, 600);
      assert.ok(iat <= Date.now() / 1000 && exp > Date.now() / 1000);
      assert.ok(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', keys.publicKey,
        Buffer.from(signature, 'base64url'), Buffer.from(header + '.' + claims)));
      return Response.json(grant, { status: 201 });
    }
    assert.equal(url, 'https://api.github.com/graphql');
    assert.equal(init.headers.Authorization, 'Bearer ' + grant.token);
    if (body.variables.input) {
      requests.push('publish');
      assert.equal(body.variables.input.discussionId, 'six');
      return Response.json({ data: { addDiscussionComment: { comment: { id: 'remote' } } } });
    }
    const id = body.variables.id;
    requests.push('import');
    return Response.json({ data: { node: {
      id, updatedAt: grant.expires_at, repository: { nameWithOwner: 'dottape/dottape.dev', isPrivate: false },
      url: 'https://github.com/dottape/dottape.dev/discussions/' + (id === 'six' ? 6 : 7),
      comments: { totalCount: 0, nodes: [], pageInfo: { hasNextPage: false, endCursor: null } },
    } } });
  });
  await pullDiscussion(env);
  assert.deepEqual(requests, ['grant', 'import', 'import']);
  db.exec("INSERT INTO community_comments(id, body, created_at, status, discussion_id) VALUES('local', 'Example', 1, 'published', 'six')");
  await syncMirror(env, 'local', '0006', 'six');
  assert.equal(db.prepare("SELECT github_id FROM community_comments WHERE id = 'local'").get().github_id, 'remote');
  assert.deepEqual(requests.slice(3), ['grant', 'publish']);
});

test('GitHub App · invalid settings, expired and wrong grants never fall back to another bot', async t => {
  let reply;
  const mock = t.mock.method(globalThis, 'fetch', async () => reply);
  const env = { ...app, GITHUB_TOKEN: 'legacy' };
  assert.equal(await botToken({ GITHUB_TOKEN: 'legacy' }), 'legacy');
  for (const bad of [{ GITHUB_APP_ID: undefined }, { GITHUB_INSTALLATION_ID: '/wrong' }, { GITHUB_PRIVATE_KEY: '' }]) {
    assert.throws(() => mirrors({ ...env, ...bad }));
    await assert.rejects(botToken({ ...env, ...bad }));
  }
  assert.equal(mock.mock.callCount(), 0);
  for (const invalid of [{ token: '' }, { expires_at: '1970-01-01' }, { permissions: { discussions: 'read' } },
    { repositories: [{ full_name: 'wrong/dottape.dev' }] }, { repositories: [] }]) {
    reply = Response.json({ ...grant, ...invalid });
    await assert.rejects(botToken(env), /Invalid GitHub installation grant/);
  }
  reply = new Response(null, { status: 403 });
  await assert.rejects(botToken(env), /unavailable/);
});
