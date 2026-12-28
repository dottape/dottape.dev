CREATE TABLE IF NOT EXISTS logins (
  id TEXT PRIMARY KEY, state TEXT NOT NULL, verifier TEXT NOT NULL,
  lang TEXT NOT NULL, destination TEXT NOT NULL, expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY, subject TEXT NOT NULL, alias TEXT NOT NULL, grantId TEXT NOT NULL,
  lang TEXT NOT NULL, expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS apps (
  id TEXT PRIMARY KEY, owner TEXT NOT NULL, name TEXT NOT NULL,
  stage TEXT NOT NULL CHECK (stage IN ('sandbox','pending','production','rejected')),
  revision TEXT, purpose TEXT, created INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS apps_owner ON apps(owner);
CREATE TABLE IF NOT EXISTS clients (
  app_id TEXT NOT NULL REFERENCES apps(id), stage TEXT NOT NULL CHECK(stage IN ('sandbox','production')),
  client_id TEXT UNIQUE, callback TEXT NOT NULL, enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),
  key_hash TEXT UNIQUE, review_lock TEXT, PRIMARY KEY(app_id,stage)
);
CREATE TABLE IF NOT EXISTS consents (
  id TEXT PRIMARY KEY, subject TEXT NOT NULL, client_id TEXT NOT NULL REFERENCES clients(client_id),
  request TEXT NOT NULL, expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS logins_expiry ON logins(expires);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires);
CREATE INDEX IF NOT EXISTS consents_expiry ON consents(expires);
CREATE TABLE IF NOT EXISTS decisions (
  app_id TEXT NOT NULL REFERENCES apps(id), revision TEXT NOT NULL, approved INTEGER NOT NULL,
  reviewer TEXT, decided INTEGER NOT NULL DEFAULT (unixepoch()), PRIMARY KEY(app_id,revision)
);
CREATE TABLE IF NOT EXISTS sandbox_testers (
  app_id TEXT NOT NULL REFERENCES apps(id) ON DELETE CASCADE,
  subject TEXT NOT NULL, username TEXT NOT NULL, membership TEXT NOT NULL UNIQUE,
  PRIMARY KEY(app_id,subject), UNIQUE(app_id,username)
);
CREATE TABLE IF NOT EXISTS disclosures (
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
CREATE TABLE IF NOT EXISTS grants (
  id TEXT PRIMARY KEY NOT NULL, client_id TEXT NOT NULL REFERENCES clients(client_id),
  subject TEXT NOT NULL, scopes TEXT NOT NULL CHECK (json_type(scopes)='array'),
  created INTEGER NOT NULL DEFAULT (unixepoch()), revoked INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS grants_active ON grants(subject,client_id) WHERE revoked IS NULL;
