import { verifiedAccountId } from './auth.mjs';

const reserved = new Set([
  'admin', 'administrator', 'admins', 'api', 'auth', 'community', 'dottape', 'help', 'login',
  'mod', 'moderator', 'moderators', 'official', 'openheard', 'owner', 'playground', 'producthunt',
  'root', 'security', 'staff', 'studio', 'support', 'system', 'team', 'unstream', 'www',
]);
const error = (status, code) => Response.json({ error: code }, { status });
const unavailable = () => Response.json({ ready: false, signedIn: false, username: null });

const allowedRoles = new Set([
  'listener', 'creator', 'artist', 'curator', 'label', 'designer', 'developer', 'node_operator', 'other',
]);
const findOwner = 'SELECT username, roles, contact_email, contact_url FROM community_usernames WHERE account_id = ?';

function validEmail(value) {
  const [local, domain, extra] = value.split('@');
  if (value.length > 254 || !domain || extra !== undefined || local.length > 64 ||
      !/^[a-zA-Z0-9!#$%&'*+/=?^_{}|~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_{}|~-]+)*$/.test(local)) return false;
  return domain.includes('.') && domain.split('.').every(label =>
    /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/.test(label));
}

function validSite(value) {
  if (value.length > 400 || /[\s\x00-\x1f\x7f<>"\\]/.test(value) ||
      !/^https:\/\/[^/?#@]+(?:[/?#]|$)/i.test(value)) return false;
  try {
    const site = new URL(value);
    return site.protocol === 'https:' && Boolean(site.hostname) && !site.username && !site.password;
  } catch { return false; }
}

function parseProfile(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).some(key => !['roles', 'contactEmail', 'contactUrl'].includes(key))) return null;
  const { roles = [], contactEmail = '', contactUrl = '' } = value;
  if (!Array.isArray(roles) || roles.length > allowedRoles.size || new Set(roles).size !== roles.length ||
      roles.some(role => !allowedRoles.has(role)) ||
      typeof contactEmail !== 'string' || typeof contactUrl !== 'string') return null;
  const email = contactEmail.trim(), site = contactUrl.trim();
  if ((email && !validEmail(email)) || (site && !validSite(site))) return null;
  return { roles, contactEmail: email, contactUrl: site };
}

function privateProfile(row) {
  return { roles: JSON.parse(row.roles), contactEmail: row.contact_email, contactUrl: row.contact_url };
}

export async function username(request, env, data, updateProfile = false) {
  const read = request.method === 'GET';
  if (!env.DB || !(env.BETTER_AUTH_SECRET?.length >= 32)) {
    return read ? unavailable() : error(503, 'unavailable');
  }

  if (read) {
    try {
      const account = await verifiedAccountId(request, env);
      // A NULL account matches no row, but detects a missing migration before sign-in.
      const row = await env.DB.prepare(findOwner).bind(account).first();
      return Response.json({ ready: true, signedIn: Boolean(account), username: row?.username ?? null,
        profile: row ? privateProfile(row) : undefined });
    } catch { return unavailable(); }
  }

  const account = await verifiedAccountId(request, env);
  if (!account) return error(401, 'unauthorized');
  const profile = parseProfile(updateProfile ? data : data?.profile === undefined ? {} : data.profile);
  if (!profile) return error(400, 'invalid_profile');
  const fields = [JSON.stringify(profile.roles), profile.contactEmail, profile.contactUrl];
  if (updateProfile) {
    const updated = await env.DB.prepare(`UPDATE community_usernames
      SET roles = ?, contact_email = ?, contact_url = ? WHERE account_id = ? RETURNING username`)
      .bind(...fields, account).first();
    return updated ? Response.json({ profile }) : error(409, 'username_required');
  }
  const raw = typeof data?.username === 'string' ? data.username.trim() : '';
  if (!/^@?[A-Za-z][A-Za-z0-9_]{2,23}$/.test(raw)) return error(400, 'invalid_username');
  const handle = raw.replace(/^@/, '').toLowerCase();
  if (reserved.has(handle.replaceAll('_', ''))) return error(409, 'reserved_username');

  // Both conflicts are resolved by the database. A retry only reads this
  // account's own claim, never the identity of the other handle holder.
  const [insert, existing] = await env.DB.batch([
    env.DB.prepare(`INSERT INTO community_usernames (account_id, username, claimed_at, roles, contact_email, contact_url)
      VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`).bind(account, handle, Math.floor(Date.now() / 1000), ...fields),
    env.DB.prepare(findOwner).bind(account),
  ]);
  if (!insert.success || !existing.success) return error(503, 'unavailable');
  const owned = existing.results[0];
  if (!owned) return error(409, 'username_taken');
  if (owned.username !== handle) return error(409, 'already_claimed');
  return Response.json({ username: owned.username, profile: privateProfile(owned) });
}
