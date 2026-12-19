-- Public authorization-code client. Only the private Community binding redeems codes.
INSERT INTO "oauthClient"
  ("id", "clientId", "name", "applicationType", "subjectType", "tokenEndpointAuthMethod",
   "disabled", "skipConsent", "requirePKCE", "grantTypes", "responseTypes", "scopes",
   "redirectUris", "createdAt", "updatedAt")
VALUES
  ('community-web', 'community-web', 'Community', 'web', 'public', 'none',
   0, 0, 1, '["authorization_code"]', '["code"]', '["profile"]',
   '["https://community.dottape.dev/account/return"]', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("clientId") DO NOTHING;

INSERT INTO "oauthClientResource" ("id", "clientId", "resourceId", "createdAt")
VALUES ('community-web-community', 'community-web', 'https://community.dottape.dev', CURRENT_TIMESTAMP)
ON CONFLICT ("clientId", "resourceId") DO NOTHING;
