-- Public authorization-code client. Only the private DevelopersIdentity binding redeems codes.
INSERT INTO "oauthClient"
  ("id", "clientId", "name", "applicationType", "subjectType", "tokenEndpointAuthMethod",
   "disabled", "skipConsent", "requirePKCE", "grantTypes", "responseTypes", "scopes",
   "redirectUris", "createdAt", "updatedAt")
VALUES
  ('developers-web', 'developers-web', 'DotTape Developers', 'web', 'public', 'none',
   0, 0, 1, '["authorization_code"]', '["code"]', '["profile"]',
   '["https://developers.dottape.dev/account/return"]', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("clientId") DO NOTHING;

INSERT INTO "oauthResource"
  ("id", "identifier", "name", "allowedScopes", "disabled", "policyVersion", "createdAt", "updatedAt")
VALUES ('developers', 'https://developers.dottape.dev', 'DotTape Developers',
        '["profile"]', 0, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("identifier") DO NOTHING;

INSERT INTO "oauthClientResource" ("id", "clientId", "resourceId", "createdAt")
VALUES ('developers-web-developers', 'developers-web', 'https://developers.dottape.dev', CURRENT_TIMESTAMP)
ON CONFLICT ("clientId", "resourceId") DO NOTHING;
