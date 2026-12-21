import { z } from '@hono/zod-openapi';
import { passkeyRequest } from './passkeys.mjs';
import { oauthPage } from './oauth.mjs';
import { requestedRFC, mirrors } from './topics.mjs';
import { auth, currentUser, githubLogin, socialProviders, verifiedIdentity, walletLogin } from './auth.mjs';
import { finish, mobile } from './mobile.mjs';
import { username } from './usernames.mjs';
import { screen, syncMirror } from './providers.mjs';

export const authActions = ['code', 'verify', 'logout', 'github', 'link-github', 'google', 'link-google', 'apple', 'link-apple', 'wallet-challenge', 'wallet-verify'];
const jsonObject = z.looseObject({});
const error = (status, code) => Response.json({ error: code }, { status });
const ok = status => Response.json({ ok: true, status });

export async function readBody(request) {
  if (!request.body || Number(request.headers.get('Content-Length')) > 16384) return null;
  const reader = request.body.getReader();
  const buffer = new Uint8Array(16384);
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (length + value.length > buffer.length) {
      await reader.cancel();
      return null;
    }
    buffer.set(value, length);
    length += value.length;
  }
  try {
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, length)));
    return jsonObject.safeParse(data).success ? data : null;
  } catch { return null; }
}

const emptyVotes = { support: 0, revise: 0, oppose: 0 };

async function thread(env, user, enabled, rfc, mirror, commenting) {
  const columns = 'SELECT c.id, COALESCE(c.github_author, a.name) AS alias, body, created_at AS createdAt, github_url AS githubUrl, github_author AS githubAuthor, parent_id AS parentId';
  const tables = ' FROM community_comments c LEFT JOIN user a ON c.account_id = a.id ';
  const { results: comments } = await env.DB.prepare(columns + tables +
    "WHERE c.rfc = ? AND status = 'published' ORDER BY created_at DESC, c.id DESC LIMIT 100").bind(rfc).all();
  const queue = user?.moderator ? (await env.DB.prepare(columns + ', status, reason' + tables +
    "WHERE c.rfc = ? AND status IN ('pending','reported') ORDER BY created_at, c.id LIMIT 100").bind(rfc).all()).results : [];
  const { results } = await env.DB.prepare(`
    SELECT vote, count(*) AS total, max(account_id = ?) AS mine
    FROM community_votes WHERE rfc = ? GROUP BY vote
  `).bind(user?.id ?? null, rfc).all();
  const votes = { ...emptyVotes };
  let vote = null;
  for (const row of results) {
    votes[row.vote] = row.total;
    if (row.mine) vote = row.vote;
  }
  return Response.json({ rfc, mirror, votes, vote, enabled, commenting, walletLogin: enabled && walletLogin(env), githubLogin: githubLogin(env), user, comments, queue });
}

async function vote(db, rfc, user, choice) {
  if (choice === null) {
    await db.prepare('DELETE FROM community_votes WHERE rfc = ? AND account_id = ?').bind(rfc, user.id).run();
  } else {
    if (typeof choice !== 'string' || !Object.hasOwn(emptyVotes, choice)) return error(400, 'invalid_request');
    await db.prepare(`INSERT INTO community_votes (rfc, account_id, vote) VALUES (?, ?, ?)
      ON CONFLICT(rfc, account_id) DO UPDATE SET vote = excluded.vote`).bind(rfc, user.id, choice).run();
  }
  return ok();
}

async function submit(env, user, input, now, rfc, discussionId) {
  const body = typeof input === 'string' ? input.trim().normalize('NFC') : '';
  if (!body || body.length > 2000 || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(body)) return error(400, 'invalid_comment');
  const db = env.DB;
  const id = crypto.randomUUID();
  const reserved = await db.prepare(`
    INSERT INTO community_comments (id, account_id, body, created_at, status, direct, rfc, discussion_id)
    SELECT ?, ?, ?, ?, 'checking', ?, ?, ? WHERE
      (SELECT count(*) FROM community_comments WHERE account_id = ? AND created_at > ?) < 5
    RETURNING id
  `).bind(id, user.id, body, now, Number(user.github), rfc, discussionId, user.id, now - 60).first();
  if (!reserved) return error(429, 'rate_limited');
  const reason = await screen(env, user.alias, body);
  const status = reason ? 'pending' : 'published';
  await db.prepare("UPDATE community_comments SET status = ?, reason = ? WHERE id = ? AND status = 'checking'")
    .bind(status, reason, id).run();
  if (!reason) await syncMirror(env, id, rfc, discussionId);
  return ok(status);
}

async function report(db, user, id, now, rfc) {
  // The insert trigger hides the comment atomically, once per reporting account.
  return db.prepare(`INSERT OR IGNORE INTO community_reports (comment_id, reporter, created_at)
    SELECT id, ?, ? FROM community_comments WHERE id = ? AND rfc = ? AND status = 'published'
    AND (SELECT count(*) FROM community_reports WHERE reporter = ? AND created_at > ?) < 5
    RETURNING comment_id`).bind(user.id, now, id, rfc, user.id, now - 3600).first();
}

function checkPost(request, env, url) {
  if (url.origin !== (env.COMMUNITY_ORIGIN || 'https://dottape.dev') ||
      request.headers.get('Origin') !== url.origin) return error(403, 'origin');
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return error(415, 'content_type');
  }
}

async function handle(request, env) {
  const url = new URL(request.url);
  const action = url.pathname.slice('/api/community/'.length);
  if (action.startsWith('passkey/')) return passkeyRequest(request, env);
  if (action.startsWith('oauth/')) return oauthPage(request, env);
  if (action.startsWith('mobile/')) return mobile(action, request, env);
  if (action === 'identity') {
    if (request.method !== 'GET') return error(405, 'method');
    if (url.origin !== (env.COMMUNITY_ORIGIN || 'https://dottape.dev') ||
        request.headers.get('Origin') !== url.origin) return error(403, 'origin');
    const identity = await verifiedIdentity(request, env);
    return identity ? Response.json(identity) : error(401, 'unauthorized');
  }
  if (action === 'username' || action === 'username/profile') {
    if (action === 'username' && request.method === 'GET') {
      if (url.origin !== (env.COMMUNITY_ORIGIN || 'https://dottape.dev') ||
          (request.headers.has('Origin') && request.headers.get('Origin') !== url.origin)) return error(403, 'origin');
      return username(request, env);
    }
    if (request.method !== 'POST') return error(405, 'method');
    return checkPost(request, env, url) ?? username(request, env, await readBody(request), action === 'username/profile');
  }
  const rfc = requestedRFC(url);
  if (!rfc) return error(400, 'invalid_request');
  const pilot = env.COMMUNITY_PILOT_RFC;
  const inScope = pilot === undefined || pilot === rfc;
  const discussionId = mirrors(env).get(rfc) ?? '';
  const external = env.COMMUNITY_BOARD === 'openheard';
  const mirror = !external && Boolean(discussionId);
  if (external && ['comment', 'vote', 'report', 'review'].includes(action)) return error(410, 'moved_to_openheard');
  const moderationReady = Boolean(env.MODERATOR_EMAIL && env.OPENAI_API_KEY);
  // A deliberately scoped pilot can offer accounts and advisory votes before posting opens.
  const mailReady = env.LOGIN_MAIL !== undefined
    ? typeof env.LOGIN_MAIL?.sendLoginCode === 'function'
    : env.MAILER?.send && env.MAIL_FROM;
  const enabled = Boolean(inScope && env.DB && mailReady &&
    env.BETTER_AUTH_SECRET?.length >= 32 && (moderationReady || pilot === rfc));
  const commenting = !external && enabled && moderationReady && (!pilot || mirror);
  if (action === 'thread' && request.method === 'GET') {
    if (!env.DB || !inScope) return Response.json({ enabled: false, commenting: false, rfc, mirror: false, votes: emptyVotes, vote: null, user: null, comments: [], queue: [] });
    const user = await currentUser(request, env);
    if (external) return Response.json({ enabled, commenting: false, rfc, mirror: false, votes: emptyVotes, vote: null,
      user, githubLogin: githubLogin(env), walletLogin: walletLogin(env), comments: [], queue: [] });
    return thread(env, user, enabled, rfc, mirror, commenting);
  }
  const callback = /^auth\/callback\/(github|google|apple)$/.exec(action);
  if (callback && enabled && socialProviders(env)[callback[1]] &&
      url.origin === (env.COMMUNITY_ORIGIN || 'https://dottape.dev')) {
    if (request.method === 'GET') return finish(await auth(action, request, env), request, env, callback[1]);
    // Apple uses form_post. Better Auth redirects to a first-party GET to validate state.
    if (callback[1] === 'apple' && request.method === 'POST' && !url.search &&
        request.headers.get('Origin') === 'https://appleid.apple.com' &&
        request.headers.get('Content-Type')?.split(';')[0].trim() === 'application/x-www-form-urlencoded') {
      return auth(action, request, env);
    }
  }
  if (request.method !== 'POST') return error(405, 'method');
  const rejected = checkPost(request, env, url);
  if (rejected) return rejected;
  if (!enabled || (!commenting && ['comment', 'review'].includes(action))) return error(503, 'unavailable');
  const data = await readBody(request);
  if (!data) return error(400, 'invalid_request');
  if (authActions.includes(action)) return auth(action, request, env, data, rfc);
  const user = await currentUser(request, env);
  if (!user) return error(401, 'unauthorized');
  const now = Math.floor(Date.now() / 1000);
  if (action === 'vote') return vote(env.DB, rfc, user, data.vote);
  if (action === 'comment') {
    // Older clients only knew RFC 0006 with an enabled mirror.
    const expected = data.mirror ?? (rfc === '0006' && !url.searchParams.has('rfc'));
    if (expected !== mirror) return error(409, 'unavailable');
    return submit(env, user, data.body, now, rfc, discussionId);
  }
  const { id, decision } = data;
  if (typeof id !== 'string' || id.length !== 36) return error(400, 'invalid_request');
  if (action === 'report') {
    if (!await report(env.DB, user, id, now, rfc)) return error(409, 'unavailable');
  } else if (action === 'review') {
    if (!user.moderator) return error(403, 'forbidden');
    if (!['approve', 'reject'].includes(decision)) return error(400, 'invalid_request');
    const changed = await env.DB.prepare(`
      UPDATE community_comments SET status = ?, reviewer = ?, reviewed_at = ?
      WHERE id = ? AND rfc = ? AND status IN ('pending','reported') RETURNING id
    `).bind(decision === 'approve' ? 'published' : 'rejected', user.id, now, id, rfc).first();
    if (!changed) return error(409, 'unavailable');
  } else return error(404, 'not_found');
  await syncMirror(env, id, rfc, discussionId);
  return ok();
}

export async function community(request, env) {
  let response;
  try { response = await handle(request, env); }
  catch { response = error(503, 'unavailable'); }
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  return response;
}
