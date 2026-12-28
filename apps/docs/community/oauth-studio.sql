-- Apply after the first-party organization bootstrap in the issuer database.
-- Public authorization-code client. Only the private StudioIdentity binding redeems codes.
INSERT INTO "oauthClient"
  ("id", "clientId", "referenceId", "name", "applicationType", "subjectType", "tokenEndpointAuthMethod",
   "disabled", "skipConsent", "requirePKCE", "grantTypes", "responseTypes", "scopes",
   "redirectUris", "createdAt", "updatedAt")
VALUES
  ('studio-web', 'studio-web', 'dottape', 'DotTape Studio', 'web', 'public', 'none',
   0, 0, 1, '["authorization_code"]', '["code"]', '["profile"]',
   '["https://studio.dottape.dev/account/return"]', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("clientId") DO NOTHING;

INSERT INTO "oauthResource"
  ("id", "identifier", "name", "allowedScopes", "disabled", "policyVersion", "createdAt", "updatedAt")
VALUES ('studio', 'https://studio.dottape.dev', 'DotTape Studio',
        '["profile"]', 0, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("identifier") DO NOTHING;

INSERT INTO "oauthClientResource" ("id", "clientId", "resourceId", "createdAt")
VALUES ('studio-web-studio', 'studio-web', 'https://studio.dottape.dev', CURRENT_TIMESTAMP)
ON CONFLICT ("clientId", "resourceId") DO NOTHING;

-- A deleted account leaves only its scoped Studio subject for cleanup.
-- Revocation and session expiry must not delete an owner's drafts.
CREATE TABLE IF NOT EXISTS studio_owners (
  subject TEXT PRIMARY KEY NOT NULL,
  account TEXT UNIQUE REFERENCES "user"(id) ON DELETE SET NULL
);
