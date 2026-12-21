import { createRoute, z } from '@hono/zod-openapi';
import { authActions } from './index.mjs';
import { passkeyActions } from './passkeys.mjs';
import { threadQuery } from './topics.mjs';

// The public host always reads the anonymous projection, even with cookies.
const thread = z.object({
  rfc: threadQuery.shape.rfc.unwrap(), enabled: z.boolean(), commenting: z.boolean(), mirror: z.boolean(),
  githubLogin: z.boolean().optional(), walletLogin: z.boolean().optional(),
  votes: z.object({ support: z.int(), revise: z.int(), oppose: z.int() }),
  user: z.null(), vote: z.null(), queue: z.array(z.unknown()).max(0),
  comments: z.array(z.object({
    id: z.string(), alias: z.string().nullable(), body: z.string(), createdAt: z.int(),
    githubUrl: z.string().nullable(), githubAuthor: z.string().nullable(), parentId: z.string().nullable(),
  })),
});
export const threadRoute = createRoute({
  method: 'get', path: '/api/community/thread', operationId: 'getThread', tags: ['Community'],
  request: { query: threadQuery },
  responses: {
    200: { description: 'Anonymous RFC discussion', content: { 'application/json': { schema: thread } } },
    400: { description: 'Invalid RFC' }, 503: { description: 'Discussion unavailable' },
  },
});

const browserPages = ['mobile/start', 'oauth/authorize', 'oauth/login', 'oauth/consent', 'oauth/profile'];
export const communityActions = {
  get: ['identity', 'username', 'auth/callback/github', 'auth/callback/google', 'auth/callback/apple', ...browserPages],
  post: [...authActions, 'username', 'username/profile', 'auth/callback/apple', ...browserPages,
    ...passkeyActions.map(action => 'passkey/' + action), 'vote', 'comment', 'report', 'review'],
};
