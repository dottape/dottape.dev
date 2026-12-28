import { loginEmail } from './auth.mjs';
import { canonicalTypes, saveProfile, requestVerification } from './organization-profiles.mjs';

const day = 86_400_000;
const uuid = () => crypto.randomUUID();
const roles = ['member', 'admin', 'owner'];
const validId = value => typeof value === 'string' && /^[a-f0-9-]{36}$/.test(value);
const validName = value => value && value.length <= 80 && !/[\p{Cc}\p{Cf}]/u.test(value);

// Only an account-managed organization can satisfy this predicate. Every
// mutation tests the actor's current role in the same statement as the write.
const authority = `SELECT actor.role FROM member actor JOIN account_organizations a USING(organizationId)
  WHERE actor.userId = ? AND actor.organizationId = ?`;
const manager = `(${authority}) IN ('owner','admin')`;
const owner = `(${authority}) = 'owner'`;
const verifiedEmail = 'SELECT lower(email) FROM user WHERE id = ? AND emailVerified = 1';
const active = "status = 'pending' AND expiresAt > ?";
const changed = async statement => (await statement.run()).meta.changes === 1;

export async function expireOrganizationInvitations(DB) {
  return DB.prepare(`DELETE FROM invitation WHERE id IN (
    SELECT i.id FROM invitation i JOIN account_organizations a USING(organizationId)
    WHERE i.expiresAt <= ? ORDER BY i.expiresAt LIMIT 100)`).bind(new Date().toISOString()).run();
}

export async function organizations(DB, userId) {
  const now = new Date().toISOString();
  const [groups, members, outgoing, incoming] = await DB.batch([
    DB.prepare(`SELECT o.id, o.name, m.role, m.id AS membership, p.username, p.types, p.bio, p.website,
        p.contactEmail, p.published, p.verification, CASE WHEN m.role='owner' THEN p.logo ELSE '' END AS logo
      FROM member m JOIN account_organizations a USING(organizationId) JOIN organization o ON o.id = a.organizationId
      LEFT JOIN organization_profiles p ON p.organizationId=o.id AND (m.role='owner' OR p.published=1)
      WHERE m.userId = ? ORDER BY o.name COLLATE NOCASE, o.id`).bind(userId),
    DB.prepare(`SELECT m.organizationId, m.id, m.role,
        CASE WHEN instr(u.name, '@') THEN NULL ELSE u.name END AS name, n.username
      FROM member me JOIN account_organizations a USING(organizationId) JOIN member m USING(organizationId)
      JOIN user u ON u.id = m.userId LEFT JOIN community_usernames n ON n.account_id = u.id
      WHERE me.userId = ? ORDER BY m.createdAt, m.id`).bind(userId),
    DB.prepare(`SELECT i.organizationId, i.id, i.email, i.expiresAt
      FROM invitation i JOIN account_organizations a USING(organizationId) JOIN member me USING(organizationId)
      WHERE me.userId = ? AND me.role IN ('owner','admin') AND ${active} ORDER BY i.createdAt`).bind(userId, now),
    DB.prepare(`SELECT i.id, o.name, i.expiresAt,
        CASE WHEN instr(u.name, '@') THEN NULL ELSE u.name END AS inviter, n.username
      FROM invitation i JOIN account_organizations a USING(organizationId) JOIN organization o ON o.id = a.organizationId
      JOIN user u ON u.id = i.inviterId LEFT JOIN community_usernames n ON n.account_id = u.id
      WHERE i.email = (${verifiedEmail}) AND ${active}
        AND NOT EXISTS (SELECT 1 FROM member WHERE organizationId = i.organizationId AND userId = ?)
      ORDER BY i.createdAt`).bind(userId, now, userId),
  ]);
  return { groups: groups.results.map(({id, name, role, membership, ...profile}) => ({
    id, name, role, membership,
    profile: profile.types ? { ...profile, username: profile.username ?? '', types: JSON.parse(profile.types),
      published: Boolean(profile.published) } : null,
    members: members.results.filter(m => m.organizationId === id),
    pending: outgoing.results.filter(i => i.organizationId === id),
  })), incoming: incoming.results };
}

export async function changeOrganization(DB, userId, form) {
  const { action, group, invitation, member, role } = form;
  const name = form.name?.trim();
  const now = new Date().toISOString();
  if (action === 'create') {
    const types = form.types?.length ? canonicalTypes(form.types) : null;
    if (!validName(name) || (form.types?.length && !types)) return false;
    const id = uuid();
    await DB.batch([
      DB.prepare('INSERT INTO organization (id, name, slug, createdAt) VALUES (?, ?, ?, ?)').bind(id, name, 'org-' + id, now),
      DB.prepare('INSERT INTO account_organizations (organizationId) VALUES (?)').bind(id),
      DB.prepare("INSERT INTO member (id, organizationId, userId, role, createdAt) VALUES (?, ?, ?, 'owner', ?)").bind(uuid(), id, userId, now),
      ...(types ? [DB.prepare('INSERT INTO organization_profiles (organizationId, types, revision) VALUES (?,?,?)')
        .bind(id, types, uuid())] : []),
    ]);
    return true;
  }
  if (action === 'accept' || action === 'decline') {
    if (!validId(invitation)) return false;
    const recipient = `id = ? AND email = (${verifiedEmail}) AND ${active}
      AND organizationId IN (SELECT organizationId FROM account_organizations)`;
    if (action === 'decline') return changed(DB.prepare(`DELETE FROM invitation WHERE ${recipient}`).bind(invitation, userId, now));
    // The address is checked at redemption. Insert and consume atomically,
    // leaving no grant that can be replayed after a member leaves.
    const membership = uuid();
    const [insert] = await DB.batch([
      DB.prepare(`INSERT INTO member (id, organizationId, userId, role, createdAt)
        SELECT ?, i.organizationId, ?, 'member', ? FROM invitation i
        WHERE ${recipient} AND i.role = 'member'
          AND EXISTS (SELECT 1 FROM member WHERE organizationId = i.organizationId AND userId = i.inviterId AND role IN ('owner','admin'))
          AND NOT EXISTS (SELECT 1 FROM member WHERE organizationId = i.organizationId AND userId = ?)`)
        .bind(membership, userId, now, invitation, userId, now, userId),
      DB.prepare('DELETE FROM invitation WHERE id = ? AND EXISTS (SELECT 1 FROM member WHERE id = ?)').bind(invitation, membership),
    ]);
    return insert.meta.changes === 1;
  }
  if (!validId(group)) return false;
  switch (action) {
    case 'saveProfile': return saveProfile(DB, userId, form);
    case 'requestVerification': return requestVerification(DB, userId, form);
    case 'rename':
      return !!validName(name) && changed(DB.prepare(`UPDATE organization SET name = ? WHERE id = ? AND ${manager}`)
        .bind(name, group, userId, group));
    case 'delete':
      return form.confirm === 'yes' && changed(DB.prepare(`DELETE FROM organization WHERE id = ? AND ${owner}`)
        .bind(group, userId, group));
    case 'invite': {
      const email = loginEmail(form.email);
      if (!email) return false;
      // Do not let a manager discover another member's private login address
      // by probing the invitation form. An existing member does not see a
      // redundant invitation and it is discarded if they leave.
      const expiresAt = new Date(Date.now() + 7 * day).toISOString();
      const [, insert] = await DB.batch([
        DB.prepare(`DELETE FROM invitation WHERE organizationId = ? AND expiresAt <= ? AND ${manager}`)
          .bind(group, now, userId, group),
        DB.prepare(`INSERT INTO invitation (id, organizationId, email, role, status, expiresAt, createdAt, inviterId)
          SELECT ?, ?, ?, 'member', 'pending', ?, ?, ? WHERE ${manager}
          AND NOT EXISTS (SELECT 1 FROM invitation WHERE organizationId = ? AND email = ? AND status = 'pending')
          AND ? != (${verifiedEmail})`)
          .bind(uuid(), group, email, expiresAt, now, userId, userId, group, group, email, email, userId),
      ]);
      return insert.meta.changes === 1;
    }
    case 'cancel':
      return validId(invitation) && changed(DB.prepare(`DELETE FROM invitation WHERE id = ? AND organizationId = ? AND ${manager}`)
        .bind(invitation, group, userId, group));
  }

  if (!validId(member)) return false;
  // A concurrent leave or demotion must never remove the last owner.
  const target = `id = ? AND organizationId = ? AND (role != 'owner' OR EXISTS (
    SELECT 1 FROM member other WHERE other.organizationId = ? AND other.role = 'owner' AND other.id != ?))`;
  const args = [member, group, group, member, userId, group];
  if (action === 'role' && roles.includes(role)) {
    return changed(DB.prepare(`UPDATE member SET role = ? WHERE ${target} AND ${owner}`).bind(role, ...args));
  }
  if (action === 'leave') {
    return changed(DB.prepare(`DELETE FROM member WHERE ${target} AND (${authority}) IS NOT NULL AND userId = ?`).bind(...args, userId));
  }
  if (action === 'remove') {
    return changed(DB.prepare(`DELETE FROM member WHERE ${target} AND
      (${owner} OR (role = 'member' AND ${manager})) AND userId != ?`).bind(...args, userId, group, userId));
  }
  return false;
}
