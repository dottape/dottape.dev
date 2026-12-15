import { botToken } from './github-app.mjs';
import { mirrors } from './topics.mjs';
import { screen } from './providers.mjs';

const fields = 'id body createdAt url author { login } isMinimized deletedAt';
const page = 'pageInfo { hasNextPage endCursor } totalCount';
const discussion = 'id updatedAt url repository { nameWithOwner isPrivate }';
const comments = `query Comments($id: ID!, $after: String) {
  node(id: $id) { ... on Discussion {
    ${discussion}
    comments(first: 25, after: $after) {
      ${page}
      nodes { ${fields} replies(first: 5) { ${page} nodes { ${fields} } } }
    }
  } }
}`;
const replies = `query Replies($id: ID!, $after: String) {
  node(id: $id) { ... on DiscussionComment {
    id discussion { ${discussion} }
    replies(first: 50, after: $after) { ${page} nodes { ${fields} } }
  } }
}`;

function check(valid) {
  if (!valid) throw new Error('Incomplete GitHub discussion snapshot');
}

// Finish the entire paginated read before inferring any removals. A broken or
// truncated connection, a moving discussion or an exhausted budget aborts the poll.
async function snapshot(token, discussionId) {
  const remote = new Map();
  let requests = 0, version, url;
  async function fetchPage(parent, after) {
    check(++requests <= 20);
    const id = parent ?? discussionId;
    const response = await fetch('https://api.github.com/graphql', {
      method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000),
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', 'User-Agent': 'DotTape-RFC' },
      body: JSON.stringify({ query: parent ? replies : comments, variables: { id, after } }),
    });
    check(response.ok);
    const { data, errors } = await response.json();
    const node = data?.node;
    check(!errors?.length && node?.id === id);
    const topic = parent ? node.discussion : node;
    check(topic?.id === discussionId && topic.repository?.isPrivate === false &&
      topic.repository.nameWithOwner === 'dottape/dottape.dev' &&
      /^https:\/\/github\.com\/dottape\/dottape\.dev\/discussions\/\d+$/.test(topic.url) &&
      typeof topic.updatedAt === 'string');
    version ??= topic.updatedAt;
    url ??= topic.url;
    check(version === topic.updatedAt && url === topic.url);
    return parent ? node.replies : node.comments;
  }

  async function collect(parent, connection) {
    let count = 0;
    const total = connection?.totalCount;
    check(Number.isSafeInteger(total) && total >= 0);
    for (;;) {
      check(connection?.totalCount === total && Array.isArray(connection.nodes) &&
        typeof connection.pageInfo?.hasNextPage === 'boolean');
      for (const comment of connection.nodes) {
        check(typeof comment?.id === 'string' && comment.id && !remote.has(comment.id) &&
          typeof comment.body === 'string' && typeof comment.isMinimized === 'boolean' &&
          Number.isFinite(Date.parse(comment.createdAt)) && typeof comment.url === 'string' &&
          comment.url.startsWith(url + '#'));
        count++;
        const { id, body, createdAt, author, deletedAt, isMinimized } = comment;
        // Never send hidden content, unsupported lengths or deleted accounts to OpenAI.
        const visible = !deletedAt && !isMinimized && typeof author?.login === 'string' &&
          author.login && body.trim() && body.length <= 16384;
        remote.set(id, visible ? { parent, body, createdAt, author: author.login, url: comment.url } : null);
        if (!parent) await collect(id, comment.replies);
      }
      if (!connection.pageInfo.hasNextPage) break;
      const cursor = connection.pageInfo.endCursor;
      check(typeof cursor === 'string' && cursor.length > 0 && count < total);
      connection = await fetchPage(parent, cursor);
    }
    check(count === total);
  }
  await collect(null, await fetchPage(null, null));
  return remote;
}

async function hash(body) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

// Compare with the pre-poll version so a report, moderation decision or outgoing
// mirror completed during a slow provider call takes precedence over this snapshot.
const unchanged = `WHERE id = ? AND github_id = ? AND github_hash IS ? AND status = ?
  AND reviewed_at IS ? AND mirror = 'idle'`;
const previous = row => [row.id, row.github_id, row.github_hash, row.status, row.reviewed_at];

export async function pullDiscussion(env) {
  if (!env.DB || !env.OPENAI_API_KEY || (env.COMMUNITY_PILOT_RFC && !env.MODERATOR_EMAIL)) return;
  const topics = mirrors(env);
  if (!topics.size) return;
  const token = await botToken(env);
  const jobs = [...topics].map(([rfc, id]) => pullTopic(env, rfc, id, token));
  const failed = (await Promise.allSettled(jobs)).find(job => job.status === 'rejected');
  if (failed) throw failed.reason;
}

async function pullTopic(env, rfc, discussionId, token) {
  const db = env.DB;
  const { results } = await db.prepare(`SELECT id, github_id, github_hash, github_author, source,
    status, reviewed_at, mirror FROM community_comments WHERE rfc = ? AND github_id IS NOT NULL
    AND (discussion_id = ? OR (rfc = '0006' AND discussion_id IS NULL))`).bind(rfc, discussionId).all();
  const local = new Map(results.map(row => [row.github_id, row]));
  const remote = await snapshot(token, discussionId);
  const parents = new Map();
  let budget = 15;

  for (const row of results) {
    if (row.status !== 'removed' && row.mirror === 'idle' && !remote.get(row.github_id)) {
      await db.prepare(`UPDATE community_comments SET status = 'removed', reason = 'github_removed',
        body = '', github_author = NULL, github_url = NULL ${unchanged}`).bind(...previous(row)).run();
    }
  }

  for (const [githubId, comment] of remote) {
    if (!comment) continue;
    const row = local.get(githubId);
    if (row && (row.status === 'removed' || row.mirror !== 'idle')) continue;
    // A marker can suppress an echo but can never claim or update a local account.
    if (!row && /^<!-- dottape:[\da-f-]{36} -->/i.test(comment.body)) continue;
    const parentId = comment.parent ? parents.get(comment.parent) : null;
    if (parentId === undefined && !row) continue;
    const digest = await hash(comment.body);
    if (row && !comment.parent) parents.set(githubId, row.id);
    if (row?.github_hash === digest && row.status !== 'checking' &&
        (row.source === 'site' || row.github_author === comment.author)) continue;
    if (budget <= 0) {
      // Defer new imports. Hide stale public versions until the next check.
      if (row?.status === 'published') {
        await db.prepare(`UPDATE community_comments SET status = 'checking' ${unchanged}`).bind(...previous(row)).run();
      }
      continue;
    }
    budget--;
    const body = comment.body.replace(/^<!-- dottape:[\da-f-]{36} -->\r?\n\r?\n/i, '') || comment.body;
    const reason = await screen(env, comment.author, body);
    const status = reason ? 'pending' : 'published';
    if (row) {
      await db.prepare(`UPDATE community_comments SET source = 'github', account_id = NULL,
        body = ?, github_author = ?, github_url = ?, github_hash = ?,
        status = CASE WHEN status IN ('reported','rejected') THEN status ELSE ? END,
        reason = CASE WHEN status IN ('reported','rejected') THEN reason ELSE ? END,
        reviewer = CASE WHEN status IN ('reported','rejected') THEN reviewer END,
        reviewed_at = CASE WHEN status IN ('reported','rejected') THEN reviewed_at END
        ${unchanged}`).bind(body, comment.author, comment.url, digest, status, reason, ...previous(row)).run();
    } else {
      const id = crypto.randomUUID();
      const inserted = await db.prepare(`INSERT INTO community_comments
        (id, body, created_at, status, reason, source, github_id, github_author, github_url, github_hash, parent_id, rfc, discussion_id)
        VALUES (?, ?, ?, ?, ?, 'github', ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(github_id) DO NOTHING RETURNING id`)
        .bind(id, body, Math.floor(Date.parse(comment.createdAt) / 1000), status, reason,
          githubId, comment.author, comment.url, digest, parentId, rfc, discussionId).first();
      if (inserted && !comment.parent) parents.set(githubId, id);
    }
  }
}
