import test from 'node:test';
import assert from 'node:assert/strict';
import { communityDB } from './helpers/community-db.mjs';
import worker from '../apps/docs/worker.mjs';

function setup(t) {
  const { db, DB } = communityDB(t);
  let code;
  const env = {
    BETTER_AUTH_SECRET: crypto.randomUUID(), MODERATOR_EMAIL: 'mod@example.test',
    MAIL_FROM: 'login@example.test', MAILER: { send(message) { code = message.text.match(/\d{6}/)[0]; } },
    GITHUB_TOKEN: 'test', GITHUB_DISCUSSION_ID: 'RFC6', OPENAI_API_KEY: 'test',
    DB,
  };
  const ai = [], gh = [];
  const scenario = { flagged: false };
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const data = JSON.parse(init.body);
    if (url === 'https://api.openai.com/v1/moderations') {
      ai.push(data);
      if (scenario.timeout) throw new Error('timeout');
      return Response.json({ results: scenario.bad ? [] : [{ flagged: false }, { flagged: scenario.flagged }] });
    }
    assert.equal(url, 'https://api.github.com/graphql');
    gh.push(data.variables.input);
    if (scenario.error) return Response.json({ errors: [{ message: 'ambiguous result' }] });
    const mutation = data.variables.input.id ? 'deleteDiscussionComment' : 'addDiscussionComment';
    return Response.json({ data: { [mutation]: { comment: { id: 'remote-' + (data.variables.input.id ? gh.length - 1 : gh.length) } } } });
  });

  async function send(action, data, cookie = '', origin = 'https://dottape.dev') {
    const response = await worker.fetch(new Request('https://dottape.dev/api/community/' + action, {
      method: data ? 'POST' : 'GET', headers: { origin, cookie, 'cf-connecting-ip': '192.0.2.4', 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }), env);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
    return { status: response.status, cookie: response.headers.get('Set-Cookie')?.split(';')[0], ...await response.json() };
  }
  async function login(alias) {
    const email = alias + '@example.test';
    assert.equal((await send('code', { email })).status, 200);
    const result = await send('verify', { email, alias, code });
    assert.ok(result.cookie);
    return result.cookie;
  }
  return { db, env, send, login, ai, gh, scenario, otp: () => code };
}

test('email sign-in asks only new users with a verified code for a name', async t => {
  const { db, send, otp } = setup(t);
  const email = 'reader@example.test';
  await send('code', { email });
  const code = otp();
  const wrong = code === '000000' ? '111111' : '000000';
  const failure = { status: 400, cookie: undefined, error: 'invalid_code' };
  assert.deepEqual(await send('verify', { email, code: wrong }), failure);
  assert.deepEqual(await send('verify', { email, code }), { status: 200, cookie: undefined, needsAlias: true });
  assert.equal(db.prepare('SELECT count(*) AS n FROM user').get().n, 0);
  assert.equal(db.prepare('SELECT count(*) AS n FROM session').get().n, 0);
  assert.equal((await send('verify', { email, code, alias: '' })).error, 'invalid_alias');
  const first = await send('verify', { email, code, alias: 'Reader' });
  assert.ok(first.cookie);
  assert.deepEqual(await send('verify', { email, code }), failure);
  const account = db.prepare('SELECT id, name FROM user').get();
  assert.equal(account.name, 'Reader');

  db.exec('DELETE FROM community_cooldowns');
  await send('code', { email });
  const next = otp();
  assert.deepEqual(await send('verify', { email, code: next === '000000' ? '111111' : '000000' }), failure);
  const login = await send('verify', { email, code: next });
  assert.ok(login.cookie);
  assert.equal(login.needsAlias, undefined);
  assert.deepEqual(db.prepare('SELECT id, name FROM user').all(), [account]);
  assert.deepEqual(await send('verify', { email, code: next }), failure);
});

test('missing names cannot bypass code expiry or the shared attempt limit', async t => {
  const { db, send, otp } = setup(t);
  const email = 'new@example.test';
  await send('code', { email });
  const code = otp();
  for (let i = 0; i < 5; i++) {
    const wrong = code === '000000' ? '111111' : '000000';
    assert.equal((await send('verify', { email, code: wrong })).error, 'invalid_code');
  }
  assert.equal((await send('verify', { email, code, alias: 'Reader' })).error, 'invalid_code');
  const other = 'other@example.test';
  await send('code', { email: other });
  db.exec('UPDATE verification SET expiresAt = 0');
  assert.equal((await send('verify', { email: other, code: otp() })).error, 'invalid_code');
  assert.equal(db.prepare('SELECT count(*) AS n FROM user').get().n, 0);
});

test('RFC discussion · no external services until configured, same-origin authenticated writes only', async t => {
  const { env, send, login, ai, gh } = setup(t);
  assert.equal((await send('code', { email: 'a@example.test' }, '', 'https://other.example')).status, 403);
  assert.equal((await send('comment', { body: 'Anonymous' })).status, 401);
  const cookie = await login('reader');
  for (const body of [' ', 'x'.repeat(2001), 'x'.repeat(17000)]) {
    assert.equal((await send('comment', { body }, cookie)).status, 400);
  }
  delete env.DB;
  assert.equal((await send('thread')).enabled, false);
  assert.equal((await send('comment', { body: 'hello' }, cookie)).status, 503);
  assert.deepEqual([ai, gh], [[], []]);
});

test('RFC discussion · public after screening, withdraw on report, moderator can restore once', async t => {
  const { send, login, ai, gh } = setup(t);
  const user = await login('reader'), mod = await login('mod');
  const body = 'Beat licence?\n@someone ![image](https://example.test/)';
  assert.equal((await send('comment', { body }, user)).status, 'published');
  assert.deepEqual(ai, [{ model: 'omni-moderation-latest', input: ['reader', body] }]);
  assert.equal(gh[0].discussionId, 'RFC6');
  assert.match(gh[0].body, /\n    @someone/);
  const { comments, user: anonymous } = await send('thread');
  assert.equal(anonymous, null);
  const [{ id }] = comments;
  assert.deepEqual(Object.keys(comments[0]).sort(), ['alias', 'body', 'createdAt', 'githubAuthor', 'githubUrl', 'id', 'parentId']);
  assert.ok((await send('report', { id }, user)).ok);
  assert.equal(gh.length, 1, 'a report alone cannot delete a remote comment');
  assert.equal((await send('thread')).comments.length, 0);
  assert.equal((await send('thread', undefined, user)).queue.length, 0);
  assert.equal((await send('thread', undefined, mod)).queue[0].status, 'reported');
  const review = { id, decision: 'approve' };
  assert.equal((await send('review', review, user)).status, 403);
  assert.ok((await send('review', review, mod)).ok);
  assert.equal((await send('review', review, mod)).status, 409);
  assert.equal((await send('report', { id }, user)).status, 409);
  assert.equal((await send('thread')).comments.length, 1);
  assert.equal(gh.length, 1, 'restoring an existing post must not send a duplicate');
  assert.ok((await send('report', { id }, mod)).ok);
  assert.ok((await send('review', { id, decision: 'reject' }, mod)).ok);
  assert.deepEqual(gh[1], { id: 'remote-1' });
  assert.doesNotMatch(JSON.stringify([gh, ai]), /example\.test@"|reader@example|email_hash|__Host/);
});

test('RFC discussion · flags, timeout and malformed moderation results stay private until a human decides', async t => {
  const { send, login, scenario, gh } = setup(t);
  const user = await login('reader'), mod = await login('mod');
  for (const mode of ['flagged', 'timeout', 'bad']) {
    scenario[mode] = true;
    assert.equal((await send('comment', { body: mode }, user)).status, 'pending');
    scenario[mode] = false;
  }
  assert.equal((await send('thread')).comments.length, 0);
  assert.deepEqual(gh, []);
  const { queue } = await send('thread', undefined, mod);
  assert.equal(queue.length, 3);
  for (const { id } of queue) assert.ok((await send('review', { id, decision: 'reject' }, mod)).ok);
  assert.equal((await send('thread', undefined, mod)).queue.length, 0);
  assert.deepEqual(gh, []);
});

test('RFC discussion · GraphQL errors never trigger duplicate sends, posts are limited', async t => {
  const { send, login, gh, db, scenario } = setup(t);
  scenario.error = true;
  const user = await login('reader');
  for (let i = 0; i < 5; i++) await send('comment', { body: 'comment ' + i }, user);
  assert.equal((await send('comment', { body: 'overflow' }, user)).status, 429);
  assert.equal(db.prepare("SELECT count(*) AS n FROM community_comments WHERE mirror = 'uncertain'").get().n, 5);
  assert.equal(gh.length, 5);
});

test('RFC discussion · only canonical topics are accepted and the legacy thread stays on 0006', async t => {
  const { send, env, ai, gh } = setup(t);
  for (const query of ['rfc=1', 'rfc=0000', 'rfc=0019', 'rfc=0001&rfc=0006', 'rfc=', 'rfc=0001%2F']) {
    assert.equal((await send('thread?' + query)).status, 400);
  }
  assert.equal((await send('thread')).rfc, '0006');
  assert.equal((await send('thread?rfc=0001')).mirror, false);
  assert.equal((await send('thread?rfc=0012')).enabled, true);
  env.GITHUB_DISCUSSION_ID_0007 = 'RFC6';
  assert.equal((await send('thread?rfc=0007')).status, 503);
  assert.deepEqual([ai, gh], [[], []]);
});

test('RFC discussion · votes are private, changeable, withdrawable and scoped to account and topic', async t => {
  const { send, login, ai, gh } = setup(t);
  const a = await login('voter'), b = await login('other');
  const cast = (cookie, vote) => send('vote?rfc=0012', { vote }, cookie);
  assert.equal((await cast('', 'support')).status, 401);
  for (const choice of [undefined, 'constructor', ['support'], 'yes', true]) {
    assert.equal((await cast(a, choice)).status, 400);
  }
  for (const choice of ['support', 'support', 'revise']) {
    assert.equal((await cast(a, choice)).ok, true);
  }
  assert.equal((await cast(b, 'oppose')).ok, true);
  assert.equal((await send('vote?rfc=0001', { vote: 'support' }, a)).ok, true);
  const view = await send('thread?rfc=0012');
  assert.equal(view.vote, null);
  assert.deepEqual(view.votes, { support: 0, revise: 1, oppose: 1 });
  assert.equal(view.user, null);
  assert.equal((await send('thread?rfc=0012', undefined, a)).vote, 'revise');
  assert.equal((await send('thread?rfc=0012', undefined, b)).vote, 'oppose');
  assert.equal((await cast(a, null)).ok, true);
  assert.deepEqual((await send('thread?rfc=0012')).votes, { support: 0, revise: 0, oppose: 1 });
  assert.equal((await send('thread?rfc=0001', undefined, a)).vote, 'support');
  assert.deepEqual([ai, gh], [[], []]);
});

test('RFC discussion · moderation and GitHub consent remain bound to the selected RFC', async t => {
  const { send, env, login, ai, gh } = setup(t);
  delete env.GITHUB_TOKEN;
  const user = await login('artist'), mod = await login('mod');
  assert.equal((await send('thread?rfc=0007')).enabled, true);
  assert.equal((await send('comment?rfc=0007', { body: 'Local', mirror: false }, user)).status, 'published');
  assert.equal(ai.length, 1);
  assert.deepEqual(gh, []);
  const [local] = (await send('thread?rfc=0007')).comments;
  assert.deepEqual((await send('thread')).comments, []);
  assert.equal((await send('report', { id: local.id }, user)).status, 409);
  assert.equal((await send('report?rfc=0007', { id: local.id }, user)).ok, true);
  assert.deepEqual((await send('thread', undefined, mod)).queue, []);
  assert.equal((await send('thread?rfc=0007', undefined, mod)).queue[0].id, local.id);
  env.GITHUB_DISCUSSION_ID_0007 = 'RFC7';
  env.GITHUB_TOKEN = 'test';
  const review = { id: local.id, decision: 'approve' };
  assert.equal((await send('review', review, mod)).status, 409);
  assert.equal((await send('review?rfc=0007', review, mod)).ok, true);
  assert.equal((await send('comment?rfc=0007', { body: 'Stale', mirror: false }, user)).status, 409);
  assert.equal((await send('comment?rfc=0007', { body: 'No consent' }, user)).status, 409);
  assert.deepEqual(gh, []);
  assert.equal((await send('comment?rfc=0007', { body: 'Share', mirror: true }, user)).status, 'published');
  assert.deepEqual(gh.map(call => call.discussionId), ['RFC7']);
  assert.equal((await send('thread?rfc=0007')).comments.length, 2);
  assert.deepEqual((await send('thread')).comments, []);
});

test('RFC discussion · independent network proposals support their own comments, votes and mirrors', async t => {
  const { send, env, login, gh, db } = setup(t);
  const cookie = await login('listener');
  env.GITHUB_DISCUSSION_ID_0018 = 'RFC18';
  for (const id of ['0013', '0014', '0015', '0016', '0017', '0018']) {
    const query = '?rfc=' + id;
    const mirror = id === '0018';
    const initial = await send('thread' + query, undefined, cookie);
    assert.equal(initial.rfc, id);
    assert.equal(initial.mirror, mirror);
    assert.equal(initial.vote, null);
    assert.deepEqual(initial.comments, []);
    assert.equal((await send('vote' + query, { vote: 'support' }, cookie)).ok, true);
    // Keep the five-comments-per-minute limit shared across RFCs.
    if (id === '0013' || id === '0018') {
      assert.equal((await send('comment' + query, { body: id, mirror }, cookie)).status, 'published');
      assert.deepEqual((await send('thread' + query)).comments.map(c => c.body), [id]);
    }
    assert.equal((await send('thread' + query)).votes.support, 1);
  }
  assert.deepEqual(gh.map(call => call.discussionId), ['RFC18']);
  const earlier = await send('thread?rfc=0012');
  assert.deepEqual(earlier.comments, []);
  assert.equal(earlier.votes.support, 0);
  for (const table of ['community_votes', 'community_comments']) {
    assert.throws(() => db.prepare("UPDATE " + table + " SET rfc = '0019'").run(), /CHECK constraint/);
  }
});

test('pilot · accounts and voting work on 0006 alone until both screening and the mirror are ready', async t => {
  const { env, send, login, ai, gh } = setup(t);
  env.COMMUNITY_PILOT_RFC = '0006';
  delete env.MODERATOR_EMAIL;
  delete env.OPENAI_API_KEY;
  delete env.GITHUB_TOKEN;
  const state = await send('thread?rfc=0006');
  assert.equal(state.enabled, true);
  assert.equal(state.commenting, false);
  assert.equal((await send('thread?rfc=0007')).enabled, false);
  assert.equal((await send('code?rfc=0007', { email: 'other@example.test' })).status, 503);
  const cookie = await login('voter');
  assert.equal((await send('vote?rfc=0006', { vote: 'support' }, cookie)).status, 200);
  assert.equal((await send('vote?rfc=0007', { vote: 'support' }, cookie)).status, 503);
  assert.equal((await send('comment?rfc=0006', { body: 'test', mirror: false }, cookie)).status, 503);
  assert.equal((await send('review', {}, cookie)).status, 503);
  env.MODERATOR_EMAIL = 'mod@example.test';
  env.OPENAI_API_KEY = 'test';
  assert.equal((await send('thread')).commenting, false);
  env.GITHUB_TOKEN = 'test';
  assert.equal((await send('thread')).commenting, true);
  assert.deepEqual([ai, gh], [[], []]);
});

test('pilot · reserve at most 75 email deliveries per UTC day across all recipients', async t => {
  const { env, db, send } = setup(t);
  env.COMMUNITY_PILOT_RFC = '0006';
  assert.equal((await send('code', { email: 'first@example.test' })).status, 200);
  db.exec("UPDATE rateLimit SET count=74 WHERE id='pilot-mail'");
  assert.equal((await send('code', { email: 'next@example.test' })).status, 200);
  assert.equal((await send('code', { email: 'last@example.test' })).status, 429);
  db.exec("UPDATE rateLimit SET lastRequest=0 WHERE id='pilot-mail'");
  assert.equal((await send('code', { email: 'newday@example.test' })).status, 200);
  assert.equal(db.prepare("SELECT count FROM rateLimit WHERE id='pilot-mail'").get().count, 1);
});

test('Openheard keeps DotTape login available and closes legacy participation', async t => {
  const { env, send, login, ai, gh } = setup(t);
  env.COMMUNITY_PILOT_RFC = '0006';
  env.COMMUNITY_BOARD = 'openheard';
  const cookie = await login('reader');
  const state = await send('thread?rfc=0006', undefined, cookie);
  assert.ok(state.user.id);
  assert.equal(state.commenting, false);
  assert.equal(state.mirror, false);
  for (const action of ['vote','comment','report','review']) {
    assert.equal((await send(action, {}, cookie)).status, 410);
  }
  assert.deepEqual([ai, gh], [[], []]);
});
