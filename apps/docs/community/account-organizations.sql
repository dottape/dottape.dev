-- Apply after oauth-organizations.sql. Only this explicitly managed subset
-- belongs in account settings and app consent. Never backfill OAuth owners.
CREATE TABLE IF NOT EXISTS account_organizations (
  organizationId TEXT PRIMARY KEY NOT NULL REFERENCES organization(id) ON DELETE CASCADE
    CHECK (organizationId NOT IN ('dottape', 'unstream'))
);

CREATE INDEX IF NOT EXISTS invitation_expires_idx ON invitation(expiresAt);

-- Membership changes also apply to outstanding invitations. A former
-- administrator must not leave reusable invitations behind on rejoining.
CREATE TRIGGER IF NOT EXISTS account_remove_invitations
AFTER DELETE ON member
WHEN EXISTS (SELECT 1 FROM account_organizations WHERE organizationId = OLD.organizationId)
BEGIN
  DELETE FROM invitation WHERE organizationId = OLD.organizationId
    AND (inviterId = OLD.userId OR email = (SELECT lower(email) FROM user WHERE id = OLD.userId));
END;

CREATE TRIGGER IF NOT EXISTS account_demote_invitations
AFTER UPDATE OF role ON member
WHEN NEW.role = 'member' AND EXISTS (SELECT 1 FROM account_organizations WHERE organizationId = NEW.organizationId)
BEGIN
  DELETE FROM invitation WHERE organizationId = NEW.organizationId AND inviterId = NEW.userId;
END;

-- The shared namespace includes unpublished claims. A conflicting INSERT
-- is a no-op, matching the existing personal username reservation contract.
CREATE TABLE IF NOT EXISTS organization_profiles (
  organizationId TEXT PRIMARY KEY NOT NULL REFERENCES account_organizations(organizationId) ON DELETE CASCADE,
  username TEXT UNIQUE CHECK(length(username) BETWEEN 3 AND 24 AND username GLOB '[a-z]*'
    AND username NOT GLOB '*[^a-z0-9_]*' AND instr(username, char(0)) = 0),
  types TEXT NOT NULL CHECK(json_valid(types) AND json_type(types)='array' AND json_array_length(types) BETWEEN 1 AND 12),
  bio TEXT NOT NULL DEFAULT '' CHECK(length(bio) <= 1000),
  website TEXT NOT NULL DEFAULT '' CHECK(length(website) <= 400),
  contactEmail TEXT NOT NULL DEFAULT '' CHECK(length(contactEmail) <= 254),
  logo TEXT NOT NULL DEFAULT '' CHECK(length(logo) <= 174788),
  published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0,1)),
  revision TEXT NOT NULL,
  verification TEXT NOT NULL DEFAULT 'none' CHECK(verification IN ('none','pending','verified','rejected')),
  proofUrl TEXT NOT NULL DEFAULT '' CHECK(length(proofUrl) <= 400),
  requestedAt INTEGER,
  verifiedAt INTEGER,
  CHECK (published = 0 OR username IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS organization_review_idx ON organization_profiles(verification,requestedAt);

CREATE TRIGGER IF NOT EXISTS account_profile_username
BEFORE INSERT ON community_usernames
WHEN EXISTS(SELECT 1 FROM organization_profiles WHERE username=NEW.username)
BEGIN SELECT RAISE(IGNORE); END;
CREATE TRIGGER IF NOT EXISTS account_profile_rename
BEFORE UPDATE OF username ON community_usernames
WHEN EXISTS(SELECT 1 FROM organization_profiles WHERE username=NEW.username)
BEGIN SELECT RAISE(ABORT,'username_taken'); END;
CREATE TRIGGER IF NOT EXISTS organization_profile_username
BEFORE INSERT ON organization_profiles
WHEN EXISTS(SELECT 1 FROM community_usernames WHERE username=NEW.username)
BEGIN SELECT RAISE(IGNORE); END;
CREATE TRIGGER IF NOT EXISTS organization_profile_rename
BEFORE UPDATE OF username ON organization_profiles
WHEN (OLD.username IS NOT NULL AND OLD.username IS NOT NEW.username)
  OR EXISTS(SELECT 1 FROM community_usernames WHERE username=NEW.username)
BEGIN SELECT RAISE(ABORT,'username_locked'); END;

-- An approval belongs to the reviewed organization and ownership, not its name.
CREATE TRIGGER IF NOT EXISTS organization_profile_name_change
AFTER UPDATE OF name ON organization WHEN OLD.name <> NEW.name
BEGIN
  UPDATE organization_profiles SET verification='none', proofUrl='', requestedAt=NULL, verifiedAt=NULL
    WHERE organizationId=NEW.id;
END;
CREATE TRIGGER IF NOT EXISTS organization_profile_owner_change
AFTER UPDATE OF role ON member WHEN OLD.role <> NEW.role AND 'owner' IN (OLD.role,NEW.role)
BEGIN
  UPDATE organization_profiles SET verification='none', proofUrl='', requestedAt=NULL, verifiedAt=NULL
    WHERE organizationId=NEW.organizationId;
END;
CREATE TRIGGER IF NOT EXISTS organization_profile_owner_left
AFTER DELETE ON member WHEN OLD.role='owner'
BEGIN
  UPDATE organization_profiles SET verification='none', proofUrl='', requestedAt=NULL, verifiedAt=NULL
    WHERE organizationId=OLD.organizationId;
END;
CREATE TRIGGER IF NOT EXISTS organization_profile_owner_added
AFTER INSERT ON member WHEN NEW.role='owner'
BEGIN
  UPDATE organization_profiles SET verification='none', proofUrl='', requestedAt=NULL, verifiedAt=NULL
    WHERE organizationId=NEW.organizationId;
END;

CREATE TRIGGER IF NOT EXISTS organization_profile_edit
AFTER UPDATE OF types,bio,website,contactEmail,logo,published ON organization_profiles
WHEN OLD.types <> NEW.types OR OLD.bio <> NEW.bio OR OLD.website <> NEW.website
  OR OLD.contactEmail <> NEW.contactEmail OR OLD.logo <> NEW.logo OR OLD.published <> NEW.published
BEGIN
  UPDATE organization_profiles SET verification='none', proofUrl='', requestedAt=NULL, verifiedAt=NULL
    WHERE organizationId=OLD.organizationId;
END;
