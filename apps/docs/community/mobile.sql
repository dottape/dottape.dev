-- Short-lived, one-use mobile transactions. Tokens are never stored in clear.
CREATE TABLE IF NOT EXISTS community_mobile (
  digest TEXT NOT NULL PRIMARY KEY,
  step TEXT NOT NULL CHECK(step IN ('start','finish','cancel','code')),
  client TEXT NOT NULL,
  provider TEXT NOT NULL,
  intent TEXT NOT NULL,
  state TEXT NOT NULL,
  challenge TEXT NOT NULL,
  subject TEXT REFERENCES user(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS community_mobile_expiry ON community_mobile(expires);
