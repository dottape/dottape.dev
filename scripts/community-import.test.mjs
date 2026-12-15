import test from 'node:test';
import assert from 'node:assert/strict';
import { communityDB } from './helpers/community-db.mjs';
import { pullDiscussion } from '../apps/docs/community/import.mjs';

const topic = {
  id: 'RFC6', url: 'https://github.com/dottape/dottape.dev/discussions/6',
  repository: { nameWithOwner: 'dottape/dottape.dev', isPrivate: false },
  updatedAt: '2026-12-14T12:00:00Z',
};

function page(nodes, endCursor = null, totalCount = nodes.length) {
  return { nodes, totalCount, pageInfo: { hasNextPage: !!endCursor, endCursor } };
}

function comment(id, body = 'Test ' + id) {
  return {
    id, body, createdAt: topic.updatedAt, author: { login: 'musician' },
    url: topic.url + '#discussioncomment-' + id, deletedAt: null, isMinimized: false, replies: page([]),
  };
}

function setup(t) {
  const { db, DB } = communityDB(t);
  const env = { DB, GITHUB_TOKEN: 'read', GITHUB_DISCUSSION_ID: 'RFC6', OPENAI_API_KEY: 'moderation' };
  const state = { comments: page([]), calls: [], inputs: [], discussion: topic };
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const { query, variables, input } = JSON.parse(init.body);
    if (url === 'https://api.openai.com/v1/moderations') {
      state.inputs.push(input);
      state.onScreen?.();
      if (state.unavailable) return new Response(null, { status: 429 });
      return Response.json({ results: input.map(text => ({ flagged: text === 'flag' })) });
    }
    assert.equal(url, 'https://api.github.com/graphql');
    assert.equal(init.headers.Authorization, 'Bearer read');
    assert.match(query, /^query /);
    state.calls.push(variables);
    state.onRead?.();
    if (state.failAt === state.calls.length) return Response.json({ errors: [{ message: 'limit' }] });
    const node = variables.id === 'RFC7'
      ? { ...topic, id: 'RFC7', url: topic.url.replace('/6', '/7'), comments: state.seven }
      : variables.id === topic.id
      ? { ...state.discussion, comments: variables.after ? state.next : state.comments }
      : { id: variables.id, discussion: state.discussion, replies: state.replies };
    return Response.json({ data: { node } });
  });
  return { env, db, state, row: id => db.prepare('SELECT * FROM community_comments WHERE github_id = ?').get(id) };
}

test('poll paginates both levels, preserves stable local IDs, moderates only new or changed GitHub text', async t => {
  const { env, state, row } = setup(t);
  const first = comment('root');
  first.replies = page([comment('a')], 'more-replies', 2);
  state.comments = page([first], 'more-comments', 2);
  state.replies = page([comment('b', 'flag')], null, 2);
  state.next = page([comment('last')], null, 2);
  await pullDiscussion(env);
  assert.deepEqual(state.calls, [
    { id: 'RFC6', after: null }, { id: 'root', after: 'more-replies' }, { id: 'RFC6', after: 'more-comments' },
  ]);
  const root = row('root');
  assert.match(root.id, /^[\da-f-]{36}$/);
  assert.equal(root.account_id, null);
  assert.equal(root.source, 'github');
  assert.equal(root.github_author, 'musician');
  assert.equal(root.github_url, first.url);
  assert.equal(root.created_at, Date.parse(topic.updatedAt) / 1000);
  assert.equal(row('a').parent_id, root.id);
  assert.equal(row('b').parent_id, root.id);
  assert.equal(row('b').status, 'pending');
  assert.equal(row('b').reason, 'flagged');
  assert.equal(row('last').status, 'published');
  await pullDiscussion(env);
  assert.equal(state.inputs.length, 4);
  first.body = 'revision';
  state.unavailable = true;
  await pullDiscussion(env);
  assert.equal(row('root').id, root.id);
  assert.equal(row('root').status, 'pending');
  assert.equal(row('root').reason, 'unavailable');
  assert.equal(row('root').body, 'revision');
  assert.equal(state.inputs.length, 5);
});

test('missing or minimized posts become tombstones only on complete and correctly scoped polls', async t => {
  const { env, row, state } = setup(t);
  state.comments = page([comment('a'), comment('b')]);
  await pullDiscussion(env);
  state.comments = page([comment('a')], 'page2', 2);
  state.failAt = 3;
  await assert.rejects(pullDiscussion(env));
  assert.equal(row('b').status, 'published');
  state.comments = page([], null, 2);
  await assert.rejects(pullDiscussion(env));
  state.comments = page([]);
  state.discussion = { ...topic, repository: { ...topic.repository, isPrivate: true } };
  await assert.rejects(pullDiscussion(env));
  state.discussion = { ...topic, repository: { ...topic.repository, nameWithOwner: 'other/repo' } };
  await assert.rejects(pullDiscussion(env));
  assert.equal(row('a').status, 'published');
  state.discussion = topic;
  state.comments = page([{ ...comment('b'), isMinimized: true }]);
  await pullDiscussion(env);
  assert.equal(row('a').status, 'removed');
  assert.equal(row('b').body, '');
  state.comments = page([comment('a'), comment('b')]);
  await pullDiscussion(env);
  assert.equal(row('a').status, 'removed');
  assert.equal(row('b').status, 'removed');
  assert.equal(state.inputs.length, 2);
});

test('unchanged site mirrors and unconfirmed markers never echo, edited mirrors lose local authorship', async t => {
  const { env, db, row, state } = setup(t);
  const id = crypto.randomUUID();
  const marker = '<!-- dottape:' + id + ' -->\n\n';
  const original = marker + '    Alias\n    \n    Music';
  const hash = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(original))).toString('hex');
  db.exec("INSERT INTO user(id,name,email,emailVerified,createdAt,updatedAt) VALUES ('me','Alias','a@example.test',1,1,1)");
  db.prepare(`INSERT INTO community_comments(id, account_id, body, created_at, status, github_id, github_hash)
    VALUES (?, 'me', 'Music', 1, 'published', 'known', ?)`).run(id, hash);
  const post = comment('known', original);
  state.comments = page([post, comment('pending', marker + '    in flight')]);
  await pullDiscussion(env);
  assert.equal(row('pending'), undefined);
  assert.equal(row('known').source, 'site');
  assert.equal(row('known').body, 'Music');
  assert.equal(state.inputs.length, 0);
  post.body = marker + 'flag';
  await pullDiscussion(env);
  const edited = row('known');
  assert.equal(edited.id, id);
  assert.equal(edited.account_id, null);
  assert.equal(edited.source, 'github');
  assert.equal(edited.status, 'pending');
  assert.equal(edited.github_author, 'musician');
  assert.deepEqual(state.inputs, [['musician', 'flag']]);
});

test('edits preserve moderation decisions, in-flight reports and new outgoing posts survive stale snapshots', async t => {
  const { env, db, row, state } = setup(t);
  state.comments = page(['a','b','c'].map(id => comment(id)));
  await pullDiscussion(env);
  db.exec("UPDATE community_comments SET status='reported', reason='report' WHERE github_id='a'");
  db.exec("UPDATE community_comments SET status='rejected' WHERE github_id='b'");
  state.onRead = () => db.exec(`INSERT INTO community_comments(id, body, created_at, status, github_id)
    VALUES ('local', 'posting now', 1, 'published', 'outgoing')`);
  state.onScreen = () => db.exec("UPDATE community_comments SET status='reported' WHERE github_id='c'");
  state.comments = page(['a','b','c'].map(id => comment(id, 'changed')));
  await pullDiscussion(env);
  assert.equal(row('a').status, 'reported');
  assert.equal(row('a').reason, 'report');
  assert.equal(row('b').status, 'rejected');
  assert.equal(row('b').body, 'changed');
  assert.equal(row('c').status, 'reported');
  assert.equal(row('c').body, 'Test c');
  assert.equal(row('outgoing').status, 'published');
});

test('cap moderation work per poll and resume deferred comments next time', async t => {
  const { env, row, state } = setup(t);
  state.comments = page(Array.from({ length: 16 }, (_, i) => comment(String(i))));
  await pullDiscussion(env);
  assert.equal(state.inputs.length, 15);
  assert.equal(row('15'), undefined);
  await pullDiscussion(env);
  assert.equal(row('15').status, 'published');
  assert.equal(state.inputs.length, 16);
});

test('do not read unconfigured providers or apply a snapshot changing between pages', async t => {
  const { env, row, state } = setup(t);
  await pullDiscussion({ ...env, OPENAI_API_KEY: '' });
  assert.equal(state.calls.length, 0);
  state.comments = page([comment('old')]);
  await pullDiscussion(env);
  state.comments = page([comment('new')], 'next', 2);
  state.next = page([comment('other')], null, 2);
  state.onRead = () => {
    if (state.calls.length === 3) state.discussion = { ...topic, updatedAt: '2026-12-15T00:00:00Z' };
  };
  await assert.rejects(pullDiscussion(env));
  assert.equal(row('old').status, 'published');
  assert.equal(row('new'), undefined);
  assert.equal(state.inputs.length, 1);
});

test('stale edits cannot undo a removal from a concurrent poll', async t => {
  const { env, db, row, state } = setup(t);
  state.comments = page([comment('old')]);
  await pullDiscussion(env);
  state.comments = page([comment('old', 'different')]);
  state.onScreen = () => db.exec("UPDATE community_comments SET status='removed', body='' WHERE github_id='old'");
  await pullDiscussion(env);
  assert.equal(row('old').status, 'removed');
  assert.equal(row('old').body, '');
});

test('independent RFC snapshots never remove comments in another discussion, even after a partial failure', async t => {
  const { env, state, row } = setup(t);
  env.GITHUB_DISCUSSION_ID_0007 = 'RFC7';
  state.comments = page([comment('six')]);
  const seven = comment('seven');
  seven.url = seven.url.replace('/6#', '/7#');
  state.seven = page([seven]);
  await pullDiscussion(env);
  assert.equal(row('six').rfc, '0006');
  assert.equal(row('seven').rfc, '0007');
  assert.equal(row('seven').discussion_id, 'RFC7');
  state.seven = page([]);
  state.discussion = { ...topic, repository: { ...topic.repository, isPrivate: true } };
  await assert.rejects(pullDiscussion(env));
  assert.equal(row('six').status, 'published');
  assert.equal(row('seven').status, 'removed');
});
