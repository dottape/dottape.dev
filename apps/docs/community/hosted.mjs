import { auth, verifiedIdentity } from './auth.mjs';

const issuer = 'https://dottape.dev';
const encoded = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const digest = async value => encoded(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))));
const key = value => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);

function validIP(ip) {
  if (typeof ip !== 'string' || !/^[0-9a-fA-F:.]{2,45}$/.test(ip)) return false;
  if (ip.includes(':')) return URL.canParse('https://[' + ip + ']/');
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(ip) && URL.canParse('https://' + ip + '/') &&
    new URL('https://' + ip + '/').hostname === ip;
}

// This private RPC never accepts a caller's cookie or returns an issuer session.
export async function hostedVerify(env, input) {
  if (!key(input?.challenge) || !validIP(input.ip)) return { error: 400 };
  if (!env.DB || !(env.BETTER_AUTH_SECRET?.length >= 32)) return { error: 503 };
  const { email, code, alias, challenge, ip } = input;
  const headers = new Headers({ origin: issuer, 'cf-connecting-ip': ip });
  const request = action => new Request(issuer + '/api/community/' + action, { method: 'POST', headers });
  try {
    const response = await auth('verify', request('verify'), env, { email, code, alias });
    if (!response.ok) return { error: response.status === 429 ? 429 : response.status >= 500 ? 503 : 400 };
    if (!response.headers.has('set-cookie')) return (await response.json()).needsAlias === true ? { needsAlias: true } : { error: 503 };
    return await hostedSessionGrant(env, response, challenge, ip);
  } catch {
    return { error: 503 };
  }
}

export async function hostedSessionGrant(env, response, challenge, ip) {
  if (!key(challenge) || !validIP(ip)) return { error: 400 };
  const cookie = response.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
  if (!cookie) return { error: 503 };
  const headers = new Headers({ origin: issuer, 'cf-connecting-ip': ip, cookie });
  const request = action => new Request(issuer + '/api/community/' + action, { method: 'POST', headers });
  try {
    let account;
    try {
      account = await verifiedIdentity(request('identity'), env);
    } finally {
      const logout = await auth('logout', request('logout'), env, {});
      if (!logout.ok) throw new Error('Temporary session logout failed');
    }
    if (account?.issuer !== issuer) return { error: 503 };
    const grant = encoded(crypto.getRandomValues(new Uint8Array(32)));
    await env.DB.prepare('INSERT INTO community_hosted_grants (digest, challenge, subject, expires) VALUES (?, ?, ?, ?)')
      .bind(await digest(grant), challenge, account.subject, Date.now() + 90_000).run();
    return { code: grant };
  } catch {
    return { error: 503 };
  }
}

export async function hostedRedeem(env, input) {
  if (!key(input?.code) || typeof input.verifier !== 'string' || !/^[A-Za-z0-9._~-]{43,128}$/.test(input.verifier)) return null;
  try {
    const grant = await env.DB.prepare(`DELETE FROM community_hosted_grants
      WHERE digest = ? AND challenge = ? AND expires > ? RETURNING subject`)
      .bind(await digest(input.code), await digest(input.verifier), Date.now()).first();
    if (!grant) return null;
    const user = await env.DB.prepare(`SELECT u.id AS subject, u.email, u.name AS alias, c.username
      FROM user u LEFT JOIN community_usernames c ON c.account_id = u.id
      WHERE u.id = ? AND u.emailVerified = 1`).bind(grant.subject).first();
    return user ? { issuer, ...user } : null;
  } catch {
    return null;
  }
}
