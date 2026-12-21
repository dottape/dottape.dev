import { siwe } from 'better-auth/plugins/siwe';
import { getAddress, verifyMessage } from 'viem';
import { createSiweMessage } from 'viem/siwe';

const chainId = 84532;
const error = (status, code = 'invalid_wallet') => Response.json({ error: code }, { status });

export function walletPlugin(origin) {
  return siwe({
    domain: new URL(origin).host,
    getNonce: async () => crypto.randomUUID().replaceAll('-', ''),
    // Never use the wallet address or a reverse record as the public display name.
    ensLookup: async () => ({ name: 'Listener-' + crypto.randomUUID().slice(0, 10) }),
    verifyMessage: async input => input.chainId === chainId && verifyMessage({
      address: input.address, message: input.message, signature: input.signature,
    }),
  });
}

// Persist the exact server-authored message. A login challenge cannot authorize a link
// and a link challenge is bound to the current session, not a user ID supplied by the client.
export async function wallet(action, request, env, data, instance, call) {
  const { intent } = data;
  if (!['link', 'login'].includes(intent)) return error(400);
  const current = await instance.api.getSession({ headers: request.headers });
  if (intent === 'link' && (!current || Date.now() - new Date(current.session.createdAt).getTime() >= 600_000)) {
    return error(401, 'unauthorized');
  }
  if (intent === 'login' && current) return error(409, 'already_linked');
  const owner = current?.session.id ?? '';
  const db = env.DB;
  const now = Math.floor(Date.now() / 1000);

  if (action === 'wallet-challenge') {
    if (data.chainId !== chainId || typeof data.address !== 'string' || !/^0x[0-9a-f]{40}$/i.test(data.address)) return error(400);
    const address = getAddress(data.address);
    const response = await call('/siwe/nonce', {});
    if (!response.ok) return response.status === 429 ? error(429, 'rate_limited') : error(503, 'unavailable');
    const { nonce } = await response.json();
    const origin = new URL(request.url);
    const message = createSiweMessage({
      domain: origin.host, uri: origin.origin, version: '1', address, chainId, nonce,
      issuedAt: new Date(now * 1000), expirationTime: new Date((now + 300) * 1000),
      statement: intent === 'link' ? 'Link this wallet to your DotTape account. No transaction or payment.'
        : 'Sign in to DotTape. No transaction or payment.',
    });
    await db.batch([
      db.prepare('DELETE FROM wallet_challenges WHERE expires <= ?').bind(now),
      db.prepare('INSERT INTO wallet_challenges(message, address, owner, expires) VALUES (?, ?, ?, ?)')
        .bind(message, address, owner, now + 300),
    ]);
    return Response.json({ ok: true, message });
  }

  const { message, signature } = data;
  if (typeof message !== 'string' || typeof signature !== 'string' || !/^0x[\da-f]{130}$/i.test(signature)) return error(400);
  const challenge = await db.prepare('DELETE FROM wallet_challenges WHERE message = ? AND owner = ? AND expires > ? RETURNING address')
    .bind(message, owner, now).first();
  if (!challenge) return error(400);
  if (intent === 'login') {
    const response = await call('/siwe/verify', { message, signature });
    if (!response.ok) return response.status === 429 ? error(429, 'rate_limited') : error(400);
    const result = Response.json({ ok: true });
    for (const cookie of response.headers.getSetCookie()) result.headers.append('Set-Cookie', cookie);
    return result;
  }

  const { address } = challenge;
  if (!await verifyMessage({ address, message, signature }).catch(() => false)) return error(400);
  const user = current.user.id;
  const date = new Date().toISOString();
  try {
    await db.batch([
      db.prepare('INSERT INTO walletAddress (id,userId,address,chainId,isPrimary,createdAt) VALUES (?,?,?,?,1,?)')
        .bind(crypto.randomUUID(), user, address, chainId, date),
      db.prepare("INSERT INTO account (id,userId,providerId,accountId,createdAt,updatedAt) VALUES (?,?,'siwe',?,?,?)")
        .bind(crypto.randomUUID(), user, address + ':' + chainId, date, date),
    ]);
  } catch (e) {
    if (String(e).includes('UNIQUE constraint')) return error(409, 'already_linked');
    throw e;
  }
  return Response.json({ ok: true });
}
