// The same policy runs in the console and on the server. RFC 8252 recommends
// claimed HTTPS links. Private-use schemes need a reverse-DNS app identifier.
const responseKeys = ['code', 'state', 'iss', 'error', 'error_description', 'error_uri'];
const nativeLabel = /^[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

function nativeCallback(value) {
  const match = /^([a-z0-9.-]{1,253}):\/{1,2}oauth\/callback$/.exec(value.split('?')[0]);
  if (!match || /^(app\.unstream|dev\.dottape)\./.test(match[1])) return false;
  const labels = match[1].split('.');
  return labels.length >= 3 && /^[a-z]{2,63}$/.test(labels[0]) && labels.every(label => nativeLabel.test(label));
}

export function validCallback(value, sandbox) {
  if (typeof value !== 'string' || value.length > 512 || /[\s\\#*\x00-\x1f\x7f-\x9f]/.test(value)) return false;
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (responseKeys.some(key => url.searchParams.has(key))) return false;
  if (!/^https?:\/\//i.test(value)) return nativeCallback(value);
  const authority = value.split(/[/?]/)[2];
  if (!authority || authority.includes('@') || url.username || url.password) return false;
  const host = url.hostname.replace(/\.$/, '');
  const loopback = host === 'localhost' || host.endsWith('.localhost') || /^127\.(\d+\.){2}\d+$/.test(host)
    || host === '[::1]' || host.startsWith('[::ffff:7f');
  if (loopback) return sandbox === true && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  return url.protocol === 'https:';
}

export function matchesReturn(registered, redirect, sandbox) {
  if (!validCallback(registered, sandbox) || typeof redirect !== 'string' || /[\s\\#\x00-\x1f\x7f-\x9f]/.test(redirect)) return false;
  const callback = new URL(registered);
  // Different private-use schemes all have origin "null". Compare the entire
  // serialized base including the scheme, authority, port and path instead.
  if (redirect.split('?')[0] !== callback.href.split('?')[0]) return false;
  const returned = new URL(redirect).searchParams;
  for (const key of responseKeys) {
    if (returned.getAll(key).length > 1) return false;
    returned.delete(key);
  }
  return returned.toString() === callback.searchParams.toString();
}
