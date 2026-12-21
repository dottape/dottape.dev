import { apple } from 'better-auth/social-providers';
import { verifyProviderIdToken } from 'better-auth/oauth2';

// Apple signs identity tokens. DotTape signs only the short-lived client
// credential used for the server-to-server authorization code exchange.
const encode = value => btoa(value).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const json = value => encode(JSON.stringify(value));

export function appleConfigured(env) {
  return env.COMMUNITY_APPLE_LOGIN === 'true' && /^[a-zA-Z0-9.-]+$/.test(env.APPLE_CLIENT_ID || '') &&
    Boolean(env.APPLE_CLIENT_SECRET || (
      /^[A-Z0-9]{10}$/.test(env.APPLE_TEAM_ID || '') && /^[A-Z0-9]{10}$/.test(env.APPLE_KEY_ID || '') &&
      /^-----BEGIN PRIVATE KEY-----\s+[A-Za-z0-9+/=\s]+-----END PRIVATE KEY-----\s*$/.test(env.APPLE_PRIVATE_KEY || '')
    ));
}

export async function appleClientSecret(env) {
  const der = atob(env.APPLE_PRIVATE_KEY.replace(/-----[^-]+-----|\s/g, ''));
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(der, char => char.charCodeAt(0)),
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const now = Math.floor(Date.now() / 1000);
  const payload = json({ alg: 'ES256', kid: env.APPLE_KEY_ID }) + '.' + json({
    iss: env.APPLE_TEAM_ID, sub: env.APPLE_CLIENT_ID, aud: 'https://appleid.apple.com', iat: now - 30, exp: now + 300,
  });
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(payload));
  return payload + '.' + encode(String.fromCharCode(...new Uint8Array(signature)));
}

// Better Auth 1.7 binds the OAuth state to this browser. Its built-in Apple
// redirect flow decodes the exchanged token without binding an OIDC nonce.
async function nonce(state) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('dottape:apple:' + state));
  return encode(String.fromCharCode(...new Uint8Array(digest)));
}

export async function appleAuthorizationURL(url) {
  const target = new URL(url);
  const state = target.searchParams.get('state');
  if (target.origin !== 'https://appleid.apple.com' || !state) throw new Error('Invalid Apple authorization');
  target.searchParams.set('response_type', 'code');
  target.searchParams.set('nonce', await nonce(state));
  return target.href;
}

export function appleUserInfo(config, state) {
  const provider = apple(config);
  return async tokens => {
    if (!state || !tokens.idToken || !await verifyProviderIdToken(provider, tokens.idToken, await nonce(state))) return null;
    const info = await provider.getUserInfo(tokens);
    if (!info?.user.emailVerified || !info.user.email) return null;
    // Never derive a public alias from a private email address.
    info.user.name = 'Listener';
    return info;
  };
}
