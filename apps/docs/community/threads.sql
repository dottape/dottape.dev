-- Apply once after discussion.sql. Existing posts belong to the original RFC 0006.
ALTER TABLE community_comments ADD COLUMN rfc TEXT NOT NULL DEFAULT '0006'
  CHECK(rfc GLOB '[0-9][0-9][0-9][0-9]' AND rfc BETWEEN '0001' AND '0018');
-- NULL identifies pre-migration RFC 0006 rows. Empty string records site-only consent.
ALTER TABLE community_comments ADD COLUMN discussion_id TEXT;
DROP INDEX IF EXISTS community_thread;
CREATE INDEX community_thread ON community_comments(rfc, status, created_at);
CREATE TABLE community_votes (
  rfc TEXT NOT NULL CHECK(rfc GLOB '[0-9][0-9][0-9][0-9]' AND rfc BETWEEN '0001' AND '0018'),
  account_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  vote TEXT NOT NULL CHECK(vote IN ('support','revise','oppose')),
  PRIMARY KEY(rfc, account_id)
);
