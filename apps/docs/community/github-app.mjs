// Installation credentials belong to the bot. User OAuth tokens never pass through here.
function appConfigured(env) {
  const { GITHUB_APP_ID: app, GITHUB_INSTALLATION_ID: installation, GITHUB_PRIVATE_KEY: key } = env;
  if ([app, installation, key].every(value => value === undefined)) return false;
  if (![app, installation].every(id => typeof id === 'string' && /^[1-9]\d*$/.test(id)) ||
      typeof key !== 'string' || !/^-----BEGIN PRIVATE KEY-----\s+[A-Za-z0-9+/=\s]+-----END PRIVATE KEY-----\s*$/.test(key)) {
    throw new Error('Invalid GitHub App configuration');
  }
  return true;
}

export function botConfigured(env) {
  return appConfigured(env) || Boolean(env.GITHUB_TOKEN);
}

const base64url = value => btoa(value).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

async function appJwt(env) {
  const now = Math.floor(Date.now() / 1000);
  const claims = { iat: now - 60, exp: now + 540, iss: env.GITHUB_APP_ID };
  const payload = base64url('{"alg":"RS256","typ":"JWT"}') + '.' + base64url(JSON.stringify(claims));
  const der = atob(env.GITHUB_PRIVATE_KEY.replace(/-----[^-]+-----|\s/g, ''));
  const algorithm = 'RSASSA-PKCS1-v1_5';
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(der, c => c.charCodeAt(0)),
    { name: algorithm, hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign(algorithm, key, new TextEncoder().encode(payload));
  return payload + '.' + base64url(String.fromCharCode(...new Uint8Array(signature)));
}

export async function botToken(env) {
  if (!appConfigured(env)) {
    if (env.GITHUB_TOKEN) return env.GITHUB_TOKEN;
    throw new Error('Missing GitHub bot credentials');
  }
  const url = 'https://api.github.com/app/installations/' + env.GITHUB_INSTALLATION_ID + '/access_tokens';
  const response = await fetch(url, {
    method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: 'Bearer ' + await appJwt(env), 'User-Agent': 'DotTape-RFC',
      Accept: 'application/vnd.github+json', 'Content-Type': 'application/json',
    },
    body: JSON.stringify({ repositories: ['dottape.dev'], permissions: { discussions: 'write' } }),
  });
  if (!response.ok) throw new Error('GitHub installation unavailable');
  const { token, expires_at, permissions, repositories } = await response.json();
  if (typeof token !== 'string' || !token.trim() || !(Date.parse(expires_at) > Date.now() + 60_000) ||
      permissions?.discussions !== 'write' || repositories?.length !== 1 ||
      repositories[0]?.full_name !== 'dottape/dottape.dev') throw new Error('Invalid GitHub installation grant');
  return token;
}
