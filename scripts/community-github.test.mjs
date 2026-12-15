import test from 'node:test';
import assert from 'node:assert/strict';
import { communityDB } from './helpers/community-db.mjs';
import worker from '../apps/docs/worker.mjs';

for (const link of [false, true]) test('Better Auth · GitHub ' + (link ? 'manual link and subsequent login' : 'callback and direct author session') + ', no bot fallback or token leakage', async t => {
  let otp;
  const { db, DB } = communityDB(t);
  const env = {
    DB, BETTER_AUTH_SECRET: crypto.randomUUID(), GITHUB_CLIENT_ID: 'test-client',
    GITHUB_CLIENT_SECRET: crypto.randomUUID(), GITHUB_TOKEN: 'test-bot', GITHUB_DISCUSSION_ID: 'test-id',
    MAILER: { send(message) { otp = message.text.match(/\d{6}/)[0]; } }, MAIL_FROM: 'login@example.test', MODERATOR_EMAIL: 'mod@example.test',
    OPENAI_API_KEY: 'test',
  };
  const origin = 'https://dottape.dev';
  const cookies = new Map();
  async function send(path, data) {
    const response = await worker.fetch(new Request(origin + '/api/community/' + path, {
      method: data ? 'POST' : 'GET', body: JSON.stringify(data),
      headers: { origin, 'Content-Type': 'application/json', 'cf-connecting-ip': '192.0.2.1',
        cookie: [...cookies].map(([key, value]) => key + '=' + value).join('; ') },
    }), env);
    for (const header of response.headers.getSetCookie()) {
      const [name, value] = header.split(';')[0].split('=');
      cookies.set(name, value);
    }
    return response;
  }
  const token = crypto.randomUUID();
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const target = new URL(url);
    calls.push(target.hostname + target.pathname);
    if (target.hostname === 'github.com' && target.pathname === '/login/oauth/access_token') {
      return Response.json({ access_token: token, token_type: 'bearer' });
    }
    if (target.hostname === 'api.github.com' && target.pathname === '/user') {
      return Response.json({ id: 713, login: 'public-alias', email: 'private@example.test', name: 'Private name' });
    }
    if (target.hostname === 'api.github.com' && target.pathname === '/user/emails') {
      return Response.json([{ email: 'private@example.test', primary: true, verified: true }]);
    }
    if (target.hostname === 'api.openai.com') return Response.json({ results: [{ flagged: false }, { flagged: false }] });
    if (target.hostname === 'api.github.com' && target.pathname === '/graphql') {
      assert.equal(init.headers.Authorization, 'Bearer ' + token);
      assert.doesNotMatch(init.body, /private@example|Private name/);
      return Response.json({ data: { addDiscussionComment: { comment: {
        id: 'real-user-post', author: { login: 'public-alias' },
        url: 'https://github.com/dottape/dottape.dev/discussions/6#discussioncomment-7',
      } } } });
    }
    throw new Error('Unexpected request');
  });
  if (link) {
    assert.equal((await send('link-github', {})).status, 401);
    const email = 'reader@example.test';
    assert.equal((await send('code', { email })).status, 200);
    assert.equal((await send('verify', { email, alias: 'Local reader', code: otp })).status, 200);
    const before = (await (await send('thread')).json()).user;
    const pending = await (await send('link-github?rfc=0007', { lang: 'it' })).json();
    const state = new URL(pending.url).searchParams.get('state');
    const linked = await send('auth/callback/github?code=link&state=' + encodeURIComponent(state));
    assert.equal(linked.headers.get('Location'), origin + '/it/rfc/0007/#discussion');
    const after = (await (await send('thread')).json()).user;
    assert.equal(after.id, before.id);
    assert.equal(after.githubLinked, true);
    assert.equal(after.github, false);
    await send('logout', {});
  }
  const start = await (await send('github', { lang: 'it', callbackURL: 'https://other.example' })).json();
  assert.ok(start.ok);
  const authorize = new URL(start.url);
  assert.equal(authorize.origin, 'https://github.com');
  assert.equal(authorize.searchParams.get('redirect_uri'), origin + '/api/community/auth/callback/github');
  assert.doesNotMatch(authorize.searchParams.get('scope') || '', /repo/);
  const result = await send('auth/callback/github?code=mock&state=' + encodeURIComponent(authorize.searchParams.get('state')));
  assert.equal(result.headers.get('Location'), origin + '/it/rfc/0006/#discussion', JSON.stringify(calls));
  const { user } = await (await send('thread')).json();
  assert.equal(user?.github, true);
  assert.equal(user.alias, link ? 'Local reader' : 'public-alias');
  assert.equal(db.prepare('SELECT count(*) AS n FROM user').get().n, 1);
  assert.notEqual(db.prepare('SELECT accessToken FROM account').get().accessToken, token);
  const comment = await send('comment', { body: 'A new recording' });
  assert.equal((await comment.json()).status, 'published');
  const { comments } = await (await send('thread')).json();
  assert.equal(comments[0].githubAuthor, 'public-alias');
  assert.equal(calls.at(-1), 'api.github.com/graphql');
  await send('report', { id: comments[0].id });
  assert.equal(calls.filter(item => item.endsWith('/graphql')).length, 1);
});
