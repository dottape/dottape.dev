import { organizationTypes } from '../../shared/organization-types.mjs';
import { parseUsername, validEmail, validSite } from './usernames.mjs';

export function canonicalTypes(values) {
  if (!Array.isArray(values) || !values.length) return null;
  const types = organizationTypes.filter(type => values.includes(type));
  return types.length === values.length ? JSON.stringify(types) : null;
}

// Keep raster uploads local, bounded and inert. Never fetch a remote logo or
// trust a submitted filename, content type or data URL as the image format.
function jpegDimensions(bytes, view) {
  if (view.getUint16(0) !== 0xffd8 || view.getUint16(bytes.length - 2) !== 0xffd9) return null;
  for (let offset = 2; offset + 9 < bytes.length;) {
    if (bytes[offset] !== 0xff) return null;
    const marker = bytes[offset + 1];
    const length = view.getUint16(offset + 2);
    if (length < 2 || offset + 2 + length > bytes.length) return null;
    if ([0xc0, 0xc1, 0xc2].includes(marker) && length >= 8) {
      return [view.getUint16(offset + 5), view.getUint16(offset + 7)];
    }
    if (marker === 0xda) return null;
    offset += 2 + length;
  }
  return null;
}

async function logoData(file) {
  if (file.size < 32 || file.size > 128 * 1024) return null;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer);
  let dimensions;
  if (file.type === 'image/png' && view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a
      && view.getUint32(8) === 13 && view.getUint32(12) === 0x49484452 && view.getUint32(bytes.length - 8) === 0x49454e44) {
    dimensions = [view.getUint32(16), view.getUint32(20)];
  } else if (file.type === 'image/jpeg') {
    dimensions = jpegDimensions(bytes, view);
  }
  if (!dimensions?.every(n => n > 0 && n <= 2048)) return null;
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return 'data:' + file.type + ';base64,' + btoa(binary);
}

const owner = `EXISTS (SELECT 1 FROM account_organizations a JOIN member m USING(organizationId)
  WHERE a.organizationId=? AND m.userId=? AND m.role='owner')`;

export async function saveProfile(DB, userId, form) {
  const { group, logo, removeLogo } = form;
  const raw = form.username?.trim() ?? '';
  const username = raw ? parseUsername(raw).handle : null;
  const types = canonicalTypes(form.types);
  const bio = form.bio?.trim().normalize('NFC') ?? '';
  const website = form.website?.trim() ?? '';
  const contactEmail = form.contactEmail?.trim() ?? '';
  const published = form.published === 'yes' ? 1 : 0;
  if (!types || (!username && (raw || published)) || bio.length > 1000 ||
      /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(bio) ||
      (contactEmail && !validEmail(contactEmail)) || (website && !validSite(website)) ||
      (logo && typeof logo.arrayBuffer !== 'function') || (removeLogo && logo?.size)) return false;
  const image = logo?.size ? await logoData(logo) : removeLogo === 'yes' ? '' : null;
  if (logo?.size && !image) return false;

  // A claim is permanent for the lifetime of the organization.
  const result = await DB.prepare(`INSERT INTO organization_profiles
    (organizationId,username,types,bio,contactEmail,website,logo,published,revision)
    SELECT ?,?,?,?,?,?,coalesce(?,''),?,? WHERE ${owner}
      AND NOT EXISTS (SELECT 1 FROM organization_profiles WHERE username=? AND organizationId<>?)
    ON CONFLICT(organizationId) DO UPDATE SET
      username=excluded.username,types=excluded.types,bio=excluded.bio,contactEmail=excluded.contactEmail,
      website=excluded.website,logo=coalesce(?,logo),published=excluded.published,revision=excluded.revision
    WHERE username IS NULL OR username=excluded.username`)
    .bind(group, username, types, bio, contactEmail, website, image, published, crypto.randomUUID(),
      group, userId, username, group, image).run();
  return result.meta.changes === 1;
}

export async function requestVerification(DB, userId, { group, proofUrl }) {
  const link = proofUrl?.trim();
  if (!link || !validSite(link)) return false;
  const result = await DB.prepare(`UPDATE organization_profiles SET verification='pending',revision=?,
    proofUrl=?,requestedAt=unixepoch(),verifiedAt=NULL
    WHERE organizationId=? AND published=1 AND verification IN ('none','rejected') AND ${owner}`)
    .bind(crypto.randomUUID(), link, group, group, userId).run();
  return result.meta.changes === 1;
}

// Do not join the account's private contact information, invitation or review evidence.
export async function publicOrganization(DB, username) {
  const row = await DB.prepare(`SELECT p.username,o.name,p.types,p.bio,p.website,p.contactEmail,p.logo,
      p.verification='verified' AS verified
    FROM organization_profiles p JOIN organization o ON o.id=p.organizationId
    WHERE p.username=? AND p.published=1`).bind(username).first();
  return row && { ...row, types: JSON.parse(row.types), verified: Boolean(row.verified) };
}
