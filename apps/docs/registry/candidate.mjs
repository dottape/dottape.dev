// A deterministic silent v0.1 fixture. No catalogue or listening grants.
export const demo = {
  url:'https://dottape.dev/node-check.tape',
  archive:'a85830d668be3f176107a77978b31df30c695c9df88f0cb465e5b6fb97c4e375',
  bytes:427, etag:'4cf9c2891af3ca72191596daa0666efd',
};

const reserved = /(?:^|\.)(?:localhost|local|internal|onion|invalid|test|example|home|lan|arpa|alt|example\.(?:com|net|org)|dottape\.dev|unstream\.app)$/;

// Require a DNS name in canonical ASCII form. Never derive paths, credentials
// or a non-standard port from user input. Public egress is enforced separately.
export function candidateOrigin(value) {
  if (typeof value !== 'string' || value.length > 266 || !/^https:\/\/[a-z\d.-]+(?::443)?\/?$/i.test(value)) return null;
  try {
    const url = new URL(value), host = url.hostname;
    const names = host.split('.');
    if (host.length > 253 || names.length < 2 || reserved.test(host) ||
        !/^[a-z]{2,63}$/.test(names.at(-1)) ||
        !names.every(n=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(n))) return null;
    return url.origin;
  } catch { return null; }
}
