import { z } from '@hono/zod-openapi';
import { appleAuthorizationURL, appleClientSecret, appleConfigured, appleUserInfo } from './apple.mjs';
import { walletPlugin, wallet } from './wallet.mjs';
import { betterAuth } from 'better-auth';
import { emailOTP } from 'better-auth/plugins/email-otp';
import { organization } from 'better-auth/plugins/organization';

// First-party ownership is provisioned by migration. Use the plugin's data
// models without its public CRUD endpoints, hooks or active-session fields.
export function organizationModels() {
  const { id, schema } = organization({ allowUserToCreateOrganization: false });
  return { id, schema: { organization: schema.organization, member: schema.member, invitation: schema.invitation } };
}

export const apiCallback = 'https://api.dottape.dev/auth/callback/';
export const githubLogin = env => Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);
export const walletLogin = env => env.COMMUNITY_WALLET_LOGIN === 'true';
export function socialProviders(env) {
  const providers = {};
  if (githubLogin(env)) providers.github = {
    clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET,
    disableDefaultScope: true, mapProfileToUser: profile => ({ name: profile.login }),
  };
  if (env.COMMUNITY_GOOGLE_LOGIN === 'true' && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    providers.google = {
      clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET, disableSignUp: true,
      disableDefaultScope: true, scope: ['openid', 'email'], includeGrantedScopes: false,
    };
  }
  if (appleConfigured(env)) {
    providers.apple = {
      clientId: env.APPLE_CLIENT_ID, clientSecret: env.APPLE_CLIENT_SECRET, disableSignUp: true,
      disableDefaultScope: true, scope: ['email'],
    };
  }
  return providers;
}

export function options(env, { disableSignUp = false } = {}) {
  const baseURL = env.COMMUNITY_ORIGIN || 'https://dottape.dev';
  return {
    appName: 'DotTape', baseURL, basePath: '/api/community/auth',
    secret: env.BETTER_AUTH_SECRET, database: env.DB,
    trustedOrigins: [baseURL],
    advanced: {
      cookiePrefix: 'dottape', useSecureCookies: true,
      ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] },
    },
    logger: { disabled: true },
    session: {
      expiresIn: 604800, disableSessionRefresh: true,
      additionalFields: { github: { type: 'boolean', defaultValue: false, input: false } },
    },
    databaseHooks: {
      session: { create: { before: async (session, ctx) => ({
        data: { ...session, github: ctx?.path === '/callback/:id' && ctx.params?.id === 'github' },
      }) } },
    },
    account: {
      encryptOAuthTokens: true,
      accountLinking: { enabled: true, disableImplicitLinking: true, allowDifferentEmails: true },
    },
    socialProviders: socialProviders(env),
    rateLimit: {
      enabled: true, storage: 'database',
      customRules: {
        '/email-otp/send-verification-otp': { window: 60, max: 10 },
        '/email-otp/check-verification-otp': { window: 60, max: 15 },
        '/sign-in/email-otp': { window: 60, max: 15 },
      },
    },
    plugins: [...(walletLogin(env) ? [walletPlugin(baseURL)] : []), emailOTP({
      disableSignUp, otpLength: 6, expiresIn: 600, allowedAttempts: 5, storeOTP: 'hashed',
      async sendVerificationOTP({ email, otp, type }, ctx) {
        try {
          if (env.LOGIN_MAIL !== undefined) {
            const accepted = await env.LOGIN_MAIL.sendLoginCode(email, otp);
            if (accepted !== true) throw new Error('Mail service did not confirm delivery');
            return;
          }
          await env.MAILER.send({
            from: env.MAIL_FROM, to: email, subject: 'DotTape sign-in code',
            text: 'Your DotTape sign-in code is ' + otp + '. It expires in 10 minutes. Do not share it.',
          });
        } catch {
          // Better Auth catches callback errors. Signal failure and invalidate the undelivered OTP.
          ctx.setHeader('X-DotTape-Mail-Failed', '1');
          await ctx.context.internalAdapter.deleteVerificationByIdentifier(type + '-otp-' + email);
        }
      },
    })],
  };
}

export async function freshSession(instance, request) {
  const value = await instance.api.getSession({ headers: request.headers });
  if (!value || Date.now() - new Date(value.session.createdAt).getTime() >= 600_000) return null;
  return value;
}

async function accountSession(request, env) {
  if (!env.BETTER_AUTH_SECRET || !request.headers.has('cookie')) return null;
  return betterAuth(options(env)).api.getSession({ headers: request.headers });
}

export async function verifiedAccountId(request, env) {
  const session = await accountSession(request, env);
  return session?.user.emailVerified === true ? session.user.id : null;
}

// Only the subject of a verified account can start a delegated client session.
// The public alias can change, and a reserved username confers no authority.
export async function verifiedIdentity(request, env) {
  const session = await accountSession(request, env);
  if (!session?.user.emailVerified) return null;
  return { issuer: env.COMMUNITY_ORIGIN || 'https://dottape.dev', subject: session.user.id, alias: session.user.name };
}

export async function currentUser(request, env) {
  const session = await accountSession(request, env);
  if (!session) return null;
  const { id, name, email } = session.user;
  const walletLinked = walletLogin(env) && Boolean(await env.DB.prepare('SELECT id FROM walletAddress WHERE userId = ?').bind(id).first());
  if (!session.user.emailVerified && !walletLinked) return null;
  const githubLinked = Boolean(await env.DB.prepare("SELECT id FROM account WHERE userId = ? AND providerId = 'github'").bind(id).first());
  return { id, alias: name, walletLinked, githubLinked, github: session.session.github === true,
    moderator: session.user.emailVerified && email.toLowerCase() === env.MODERATOR_EMAIL?.trim().toLowerCase() };
}

export async function githubToken(env, userId) {
  const account = await env.DB.prepare("SELECT id FROM account WHERE userId = ? AND providerId = 'github'").bind(userId).first();
  if (!account) throw new Error('GitHub account unavailable');
  const { accessToken } = await betterAuth(options(env)).api.getAccessToken({ body: { accountId: account.id, userId } });
  if (!accessToken) throw new Error('GitHub authorization unavailable');
  return accessToken;
}

function error(status, code) {
  return Response.json({ error: code }, { status });
}

const emailAddress = z.string().trim().toLowerCase().max(254).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
const verificationCode = z.string().regex(/^\d{6}$/);

export function loginEmail(value) {
  return emailAddress.safeParse(value).data ?? null;
}

// Only expose fixed operations. Never forward a client-selected OAuth callback, scope or user ID.
export async function auth(action, request, env, data, rfc, mobile, federation) {
  if (action.startsWith('wallet-') && !walletLogin(env)) return error(404, 'not_found');
  // The account could disappear between the code check and sign-in.
  const existingOnly = action === 'verify' && data.alias === undefined;
  const config = options(env, { disableSignUp: existingOnly });
  if (action === 'auth/callback/apple' && request.method === 'POST') {
    config.trustedOrigins.push('https://appleid.apple.com');
  }
  // Keep the signing key out of Better Auth and unrelated email/passkey requests.
  const apple = config.socialProviders.apple;
  if (apple && !apple.clientSecret && ['apple', 'link-apple', 'auth/callback/apple'].includes(action)) {
    try { apple.clientSecret = await appleClientSecret(env); }
    catch { return error(503, 'unavailable'); }
  }
  // Better Auth carries the explicit hosted or mobile signup intent in protected state.
  const callback = /^auth\/callback\/(google|apple)$/.exec(action);
  if (callback && config.socialProviders[callback[1]]) {
    Object.assign(config.socialProviders[callback[1]], { disableSignUp: false, disableImplicitSignUp: true });
  }
  if (apple && action === 'auth/callback/apple' && request.method === 'GET') {
    apple.getUserInfo = appleUserInfo({ ...apple }, new URL(request.url).searchParams.get('state'));
  }
  // Better Auth uses this same URI for provider authorization and code redemption.
  if (federation?.apiCallback) {
    const provider = callback?.[1] ?? action.replace(/^link-/, '');
    if (!config.socialProviders[provider]) return error(503, 'unavailable');
    config.socialProviders[provider].redirectURI = apiCallback + provider;
  }
  const instance = betterAuth(config);
  if (action.startsWith('auth/callback/')) return instance.handler(request);
  function call(path, body) {
    const headers = new Headers(request.headers);
    headers.delete('Content-Length');
    headers.set('Content-Type', 'application/json');
    return instance.handler(new Request(config.baseURL + config.basePath + path, {
      method: 'POST', headers, body: JSON.stringify(body),
    }));
  }
  if (action.startsWith('wallet-')) return wallet(action, request, env, data, instance, call);
  let path, body;
  const social = /^(link-)?(github|google|apple)$/.exec(action);
  if (social) {
    const [, link, provider] = social;
    if (!config.socialProviders[provider]) return error(503, 'unavailable');
    if (link) {
      const session = await freshSession(instance, request);
      if (!session || (provider !== 'github' && session.user.emailVerified !== true)) return error(401, 'unauthorized');
    }
    const prefix = ['it', 'fr', 'es'].includes(data.lang) ? '/' + data.lang : '';
    path = link ? '/link-social' : '/sign-in/social';
    const destination = provider !== 'github' ? '/#claim'
      : !link && data.returnTo === 'nodes' ? '/nodes/' : '/rfc/' + rfc + '/#discussion';
    body = { provider, callbackURL: config.baseURL + prefix + destination, disableRedirect: true };
    if (federation) {
      body.callbackURL = federation.resume;
      body.errorCallbackURL = federation.resume;
      if (!link) body.requestSignUp = federation.intent === 'signup';
    }
    if (mobile) {
      body.callbackURL = config.baseURL + '/api/community/mobile/finish?ticket=' + mobile.ticket;
      body.errorCallbackURL = config.baseURL + '/api/community/mobile/cancel?ticket=' + mobile.cancel;
      if (!link) body.requestSignUp = mobile.intent === 'signup';
    }
  } else if (action === 'logout') {
    path = '/sign-out';
    body = {};
  } else {
    const email = loginEmail(data.email);
    if (!email) return error(400, 'invalid_email');
    if (action === 'code') {
      const now = Math.floor(Date.now() / 1000);
      const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(env.BETTER_AUTH_SECRET + '\n' + email));
      await env.DB.prepare('DELETE FROM community_cooldowns WHERE sent <= ?').bind(now - 60).run();
      const reserved = await env.DB.prepare('INSERT OR IGNORE INTO community_cooldowns(hash,sent) VALUES (?,?) RETURNING sent')
        .bind(btoa(String.fromCharCode(...new Uint8Array(hash))), now).first();
      // Only the issuer form distinguishes a repeat from a delivery limit.
      // Keep the public API identical and never look up the recipient's account.
      if (!reserved) return error(429, federation ? 'code_pending' : 'rate_limited');
      if (env.COMMUNITY_PILOT_RFC) {
        // Count reservations atomically before delivery. No recipient data in the daily budget.
        const day = Math.floor(now / 86400);
        const quota = await env.DB.prepare(`INSERT INTO rateLimit(id, key, count, lastRequest)
          VALUES ('pilot-mail', 'pilot-mail', 1, ?)
          ON CONFLICT(id) DO UPDATE SET count = CASE WHEN lastRequest < ? THEN 1 ELSE count + 1 END,
            lastRequest = excluded.lastRequest WHERE lastRequest < ? OR count < 75 RETURNING count`)
          .bind(now * 1000, day * 86400000, day * 86400000).first();
        if (!quota) return error(429, 'rate_limited');
      }
      path = '/email-otp/send-verification-otp';
      body = { email, type: 'sign-in' };
    } else {
      const name = typeof data.alias === 'string' ? data.alias.trim().normalize('NFC') : '';
      if (!existingOnly && !/^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,31}$/u.test(name)) return error(400, 'invalid_alias');
      if (!verificationCode.safeParse(data.code).success) return error(400, 'invalid_code');
      if (existingOnly) {
        // Better Auth restores the verified OTP with its original expiry. It
        // reports a missing account only after verifying the code.
        const check = await call('/email-otp/check-verification-otp', { email, otp: data.code, type: 'sign-in' });
        if (check.status === 429) return error(429, 'rate_limited');
        if (check.status >= 500) return error(503, 'unavailable');
        const result = await check.json();
        if (check.status === 400 && result.code === 'USER_NOT_FOUND') return Response.json({ needsAlias: true });
        if (!check.ok || result.success !== true) return error(400, 'invalid_code');
      }
      path = '/sign-in/email-otp';
      body = { email, name: existingOnly ? undefined : name, otp: data.code };
    }
  }
  const response = await call(path, body);
  if (response.status === 429) return error(429, 'rate_limited');
  if (response.status >= 500 || response.headers.has('X-DotTape-Mail-Failed')) return error(503, 'unavailable');
  if (!response.ok) return error(400, action === 'verify' ? 'invalid_code' : 'invalid_request');
  const url = social ? (await response.json()).url : undefined;
  const result = Response.json({ ok: true, url: social?.[2] === 'apple' ? await appleAuthorizationURL(url) : url });
  for (const cookie of response.headers.getSetCookie()) result.headers.append('Set-Cookie', cookie);
  return result;
}
