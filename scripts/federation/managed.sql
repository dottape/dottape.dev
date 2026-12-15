-- One-time activation, after admission. Only the six already approved public demo locations.
CREATE TABLE IF NOT EXISTS managed (
  node TEXT NOT NULL, archive TEXT NOT NULL, revision TEXT NOT NULL,
  expected_grant INTEGER NOT NULL, expected_proof INTEGER NOT NULL, renewed_at INTEGER,
  PRIMARY KEY(node,archive), FOREIGN KEY(node,archive) REFERENCES replicas(node,archive) ON DELETE CASCADE
) STRICT;
CREATE TABLE IF NOT EXISTS weekly_plays (
  week TEXT NOT NULL, archive TEXT NOT NULL, side TEXT NOT NULL CHECK(side IN ('A','B')),
  position INTEGER NOT NULL CHECK(position>0), listens INTEGER NOT NULL,
  PRIMARY KEY(week,archive,side,position)
) STRICT;
CREATE TABLE IF NOT EXISTS weekly_downloads (
  week TEXT NOT NULL, archive TEXT NOT NULL, node TEXT NOT NULL, downloads INTEGER NOT NULL,
  PRIMARY KEY(week,archive,node)
) STRICT;
-- Only short-lived, random node nonces. No request or client metadata.
CREATE TABLE IF NOT EXISTS delivery_nonces (
  nonce TEXT PRIMARY KEY NOT NULL, expires INTEGER NOT NULL
) STRICT;
INSERT OR IGNORE INTO managed(node,archive,revision,expected_grant,expected_proof)
SELECT r.node,r.archive,r.revision,r.grant_until,s.verified_until
FROM replicas r JOIN services s ON s.id=r.node
WHERE s.purpose='node' AND ((s.id='dottape' AND s.origin='https://tapes.dottape.dev')
  OR (s.id='unstream' AND s.origin='https://tapes.unstream.app'))
  AND s.verified_until>unixepoch()*1000 AND r.grant_until>unixepoch()*1000
  AND r.archive IN ('25b385ed5b82244731740a05253db0f1c62f40dfc8cfceaaecd5493a2cef885b',
    '9ba35f94046fbe17b1a7fd895fef21d00230425ec88ea16e215b316463c0eaf4',
    'b3e99ddd02e0ad0f36ccd891ab975b82083e20c3379d0ef3f5e09b9ccbd493b7');
UPDATE replicas SET analytics_from=unixepoch()*1000 WHERE analytics_from IS NULL AND EXISTS
  (SELECT 1 FROM managed m WHERE m.node=replicas.node AND m.archive=replicas.archive AND m.revision=replicas.revision AND m.renewed_at IS NULL);
