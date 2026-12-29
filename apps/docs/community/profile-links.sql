-- Apply after usernames.sql and account-organizations.sql. No private contact backfill.
CREATE TABLE IF NOT EXISTS personal_profile_links (
  accountId TEXT PRIMARY KEY NOT NULL REFERENCES community_usernames(account_id) ON DELETE CASCADE,
  links TEXT NOT NULL CHECK(json_valid(links) AND json_type(links)='array' AND json_array_length(links)<=12)
);
CREATE TABLE IF NOT EXISTS organization_profile_links (
  organizationId TEXT PRIMARY KEY NOT NULL REFERENCES organization_profiles(organizationId) ON DELETE CASCADE,
  links TEXT NOT NULL CHECK(json_valid(links) AND json_type(links)='array' AND json_array_length(links)<=12)
);
