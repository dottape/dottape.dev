import { validSite } from './usernames.mjs';
import { publicOrganization } from './organization-profiles.mjs';
import { profileLinkLimit as slots } from '../../shared/profile-links.mjs';

function address(input) {
  if (typeof input !== 'string' || !validSite(input)) return null;
  const url = new URL(input);
  if (!url.hostname.includes('.') || url.port || url.href.length > 400) return null;
  return url.href;
}

function readLinks(json) {
  if (!json) return [];
  return JSON.parse(json).filter(link => Number.isInteger(link?.slot) && link.slot >= 0 &&
    link.slot < slots && address(link.url) && typeof link.visible === 'boolean');
}

// The account's contact URL, email, roles, alias and provider credentials are never selected.
export async function editableProfiles(DB, userId) {
  const { results } = await DB.prepare(`SELECT c.username, NULL AS name, l.links, 1 AS published
    FROM community_usernames c LEFT JOIN personal_profile_links l ON l.accountId=c.account_id
    WHERE c.account_id=?
    UNION ALL SELECT p.username, o.name, l.links, p.published
    FROM organization_profiles p JOIN organization o ON o.id=p.organizationId
    JOIN member m ON m.organizationId=p.organizationId
    LEFT JOIN organization_profile_links l ON l.organizationId=p.organizationId
    WHERE m.userId=? AND m.role='owner' AND p.username IS NOT NULL`).bind(userId, userId).all();
  return results.map(row => ({ ...row, links: readLinks(row.links) }));
}

export async function saveLinks(DB, userId, form) {
  if (form.action !== 'saveLinks' || !/^[a-z][a-z0-9_]{2,23}$/.test(form.handle ?? '')) return false;
  const links = [];
  for (let slot = 0; slot < slots; slot++) {
    const raw = form['url' + slot]?.trim();
    if (!raw) continue;
    const url = address(raw);
    if (!url || links.some(link => link.url === url)) return false;
    links.push({ slot, url, visible: form['show' + slot] === 'yes' });
  }
  // Check handle and ownership again inside each write, including on conflict.
  const data = JSON.stringify(links);
  const statement = form.kind === 'person'
    ? DB.prepare(`INSERT INTO personal_profile_links(accountId,links)
        SELECT account_id,? FROM community_usernames WHERE account_id=? AND username=?
        ON CONFLICT(accountId) DO UPDATE SET links=excluded.links`)
    : form.kind === 'organization'
      ? DB.prepare(`INSERT INTO organization_profile_links(organizationId,links)
          SELECT p.organizationId,? FROM organization_profiles p JOIN member m USING(organizationId)
          WHERE m.userId=? AND m.role='owner' AND p.username=?
          ON CONFLICT(organizationId) DO UPDATE SET links=excluded.links`)
      : null;
  return !!statement && (await statement.bind(data, userId, form.handle).run()).meta.changes === 1;
}

export async function publicProfile(DB, username) {
  const org = await publicOrganization(DB, username);
  const row = await DB.prepare(org
    ? `SELECT l.links FROM organization_profiles p JOIN organization_profile_links l USING(organizationId)
        WHERE p.username=? AND p.published=1`
    : `SELECT l.links FROM community_usernames c JOIN personal_profile_links l ON c.account_id=l.accountId
        JOIN user u ON u.id=c.account_id WHERE c.username=? AND u.emailVerified=1`).bind(username).first();
  const links = readLinks(row?.links).filter(link => link.visible).map(link => link.url);
  if (org) return { ...org, links };
  return links.length ? { person: true, username, links } : null;
}
