-- Only the digest of each one-time authorization code is stored.
CREATE TABLE IF NOT EXISTS community_hosted_grants (
  digest TEXT NOT NULL PRIMARY KEY,
  challenge TEXT NOT NULL,
  subject TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS community_hosted_expiry ON community_hosted_grants(expires);
