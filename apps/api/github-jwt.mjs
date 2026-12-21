const base64url = value => btoa(value).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

export async function appJwt(appId, privateKey) {
  const now = Math.floor(Date.now() / 1000);
  const claims = { iat: now - 60, exp: now + 540, iss: appId };
  const payload = base64url('{"alg":"RS256","typ":"JWT"}') + '.' + base64url(JSON.stringify(claims));
  const der = atob(privateKey.replace(/-----[^-]+-----|\s/g, ''));
  const algorithm = 'RSASSA-PKCS1-v1_5';
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(der, c => c.charCodeAt(0)),
    { name: algorithm, hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign(algorithm, key, new TextEncoder().encode(payload));
  return payload + '.' + base64url(String.fromCharCode(...new Uint8Array(signature)));
}
