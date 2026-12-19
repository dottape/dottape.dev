-- Apply after oauth-provider.sql. Never modify a grant or an existing consent.
-- Better Auth intersects the scope lists of all requested resources. The issuer
-- restricts access to the two exact scope/audience combinations and projects
-- each service's permissions separately.
UPDATE oauthClient SET scopes = json_insert(scopes, '$[#]', 'unstream:preferences'), updatedAt = CURRENT_TIMESTAMP
WHERE clientId IN ('unstream-ios', 'unstream-android')
  AND NOT EXISTS (SELECT 1 FROM json_each(oauthClient.scopes) WHERE value = 'unstream:preferences');

UPDATE oauthResource SET allowedScopes = json_insert(allowedScopes, '$[#]', 'unstream:preferences'), updatedAt = CURRENT_TIMESTAMP
WHERE identifier = 'https://community.dottape.dev'
  AND NOT EXISTS (SELECT 1 FROM json_each(oauthResource.allowedScopes) WHERE value = 'unstream:preferences');

INSERT INTO oauthResource (id, identifier, name, allowedScopes, disabled, policyVersion, createdAt, updatedAt)
VALUES ('unstream-preferences', 'https://api.unstream.app', 'Unstream',
  '["profile","community:read","community:write","unstream:preferences"]', 0, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (identifier) DO NOTHING;

INSERT INTO oauthClientResource (id, clientId, resourceId, createdAt)
VALUES ('unstream-ios-preferences', 'unstream-ios', 'https://api.unstream.app', CURRENT_TIMESTAMP),
       ('unstream-android-preferences', 'unstream-android', 'https://api.unstream.app', CURRENT_TIMESTAMP)
ON CONFLICT (clientId, resourceId) DO NOTHING;
