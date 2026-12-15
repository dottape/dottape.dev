import { botToken } from './github-app.mjs';
import { githubToken } from './auth.mjs';

// No account IDs, email addresses, cookies or request headers go to the classifiers.
export async function screen(env, alias, body) {
  try {
    const response = await fetch('https://api.openai.com/v1/moderations', {
      method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000),
      headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'omni-moderation-latest', input: [alias, body] }),
    });
    if (response.ok) {
      const { results } = await response.json();
      if (Array.isArray(results) && results.length === 2) {
        if (results.every(item => item?.flagged === false)) return null;
        if (results.some(item => item?.flagged === true)) return 'flagged';
      }
    }
  } catch { /* Treat provider failures as pending. */ }
  return 'unavailable';
}

async function github(env, row, discussionId) {
  // Literal code blocks prevent mentions, tracking images and Markdown links in user input.
  const token = row.direct ? await githubToken(env, row.account_id) : await botToken(env);
  const mutation = row.github_id ? 'deleteDiscussionComment' : 'addDiscussionComment';
  const input = row.github_id ? { id: row.github_id } : {
    discussionId,
    body: '<!-- dottape:' + row.id + ' -->\n\n' +
      ((row.direct ? '' : row.alias + '\n\n') + row.body).split(/\r\n?|\n/).map(line => '    ' + line).join('\n'),
  };
  const type = mutation === 'addDiscussionComment' ? 'AddDiscussionCommentInput' : 'DeleteDiscussionCommentInput';
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', 'User-Agent': 'DotTape-RFC' },
    body: JSON.stringify({
      query: 'mutation($input: ' + type + '!) { ' + mutation + '(input: $input) { comment { id url author { login } } } }',
      variables: { input },
    }),
  });
  if (!response.ok) throw new Error('GitHub unavailable');
  const { data, errors } = await response.json();
  const id = data?.[mutation]?.comment?.id;
  if (errors?.length || typeof id !== 'string' || !id || (row.github_id && id !== row.github_id)) {
    throw new Error('Unconfirmed mirror');
  }
  if (row.github_id) return [null, null, null, null];
  const { url, author } = data[mutation].comment;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input.body));
  const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  return [id, url ?? null, row.direct ? author?.login ?? null : null, hash];
}

// Serialize publication and withdrawal per comment. Recheck after sending in case a
// moderator decision arrived in flight. Unknown outcomes require reconciliation, never blind retries.
export async function syncMirror(env, id, rfc, discussionId) {
  if (!discussionId) return;
  const db = env.DB;
  for (let attempt = 0; attempt < 3; attempt++) {
    const row = await db.prepare(`
      UPDATE community_comments SET mirror = 'sending'
      WHERE id = ? AND rfc = ? AND (discussion_id = ? OR (rfc = '0006' AND discussion_id IS NULL))
        AND mirror = 'idle' AND source = 'site'
        AND ((status = 'published' AND github_id IS NULL)
          OR (status = 'rejected' AND github_id IS NOT NULL AND direct = 0))
      RETURNING id, body, github_id, direct, account_id, (SELECT name FROM user WHERE id = account_id) AS alias
    `).bind(id, rfc, discussionId).first();
    if (!row) return;
    try {
      const remote = await github(env, row, discussionId);
      await db.prepare("UPDATE community_comments SET mirror = 'idle', github_id = ?, github_url = ?, github_author = ?, github_hash = ? WHERE id = ?")
        .bind(...remote, id).run();
    } catch {
      await db.prepare("UPDATE community_comments SET mirror = 'uncertain' WHERE id = ?").bind(id).run();
      return;
    }
  }
}
