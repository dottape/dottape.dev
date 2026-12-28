-- Existing Developers databases only. Apply as one atomic batch.
-- No foreign keys point to disclosures. Preserve all earlier revisions.
CREATE TABLE disclosures_new (
  app_id TEXT NOT NULL REFERENCES apps(id), revision TEXT PRIMARY KEY NOT NULL,
  scopes TEXT NOT NULL CHECK (json(scopes) IN (
    '["profile"]',
    '["profile","alias"]',
    '["profile","organizations:read"]',
    '["profile","alias","organizations:read"]',
    '["profile","organizations:read","memberships:read"]',
    '["profile","alias","organizations:read","memberships:read"]',
    '["profile","organizations:read","memberships:read","members:read"]',
    '["profile","alias","organizations:read","memberships:read","members:read"]',
    '["profile","organizations:read","organization-profiles:read"]',
    '["profile","alias","organizations:read","organization-profiles:read"]',
    '["profile","organizations:read","memberships:read","organization-profiles:read"]',
    '["profile","alias","organizations:read","memberships:read","organization-profiles:read"]',
    '["profile","organizations:read","memberships:read","members:read","organization-profiles:read"]',
    '["profile","alias","organizations:read","memberships:read","members:read","organization-profiles:read"]'
  )),
  sharing TEXT NOT NULL CHECK (length(trim(sharing)) BETWEEN 5 AND 500)
);
INSERT INTO disclosures_new(app_id,revision,scopes,sharing)
  SELECT app_id,revision,scopes,sharing FROM disclosures;
DROP TABLE disclosures;
ALTER TABLE disclosures_new RENAME TO disclosures;
