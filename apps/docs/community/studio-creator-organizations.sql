-- Issuer database only, after oauth-studio.sql and account-organizations.sql.
-- Deleting an organization retires the source link. A retry must not restore
-- the organization or give a former owner access after a transfer.
CREATE TABLE IF NOT EXISTS studio_creator_organizations (
  creatorId TEXT PRIMARY KEY NOT NULL,
  subject TEXT NOT NULL REFERENCES studio_owners(subject) ON DELETE CASCADE,
  sourceRevision INTEGER NOT NULL CHECK(sourceRevision > 0),
  organizationId TEXT UNIQUE REFERENCES account_organizations(organizationId) ON DELETE SET NULL,
  importedAt INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS studio_creator_subject_idx ON studio_creator_organizations(subject);

-- A deleted account must not leave the private copy of a solo profile behind.
-- Shared organizations keep their own lifecycle. Studio later retires the
-- subject through its existing deletion acknowledgement.
CREATE TRIGGER IF NOT EXISTS studio_creator_remove_solo_draft
AFTER DELETE ON member
WHEN OLD.role = 'owner' AND NOT EXISTS (
  SELECT 1 FROM member WHERE organizationId=OLD.organizationId
) AND EXISTS (
  SELECT 1 FROM studio_creator_organizations s
  JOIN organization_profiles p ON p.organizationId=s.organizationId
  WHERE s.organizationId=OLD.organizationId AND p.published=0
)
BEGIN
  DELETE FROM organization WHERE id=OLD.organizationId;
END;
