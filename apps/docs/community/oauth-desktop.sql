-- Apply to the identity DB after oauth-provider.sql and oauth-preferences.sql.
-- Desktop clients use the system browser and S256. Only the exact registered
-- callback is accepted. A desktop app must bind its loopback listener before
-- opening the browser and abort if the specified port is unavailable.
-- Replays preserve existing registrations, including manual disables.
INSERT INTO oauthClient
  (id, clientId, name, applicationType, subjectType, tokenEndpointAuthMethod,
   disabled, skipConsent, requirePKCE, grantTypes, responseTypes, scopes,
   redirectUris, createdAt, updatedAt)
VALUES
  ('unstream-macos', 'unstream-macos', 'Unstream macOS', 'native', 'public', 'none',
   0, 0, 1, '["authorization_code"]', '["code"]',
   '["profile","community:read","community:write","unstream:preferences"]',
   '["app.unstream.player.macos://oauth/callback"]', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('unstream-windows', 'unstream-windows', 'Unstream Windows', 'native', 'public', 'none',
   0, 0, 1, '["authorization_code"]', '["code"]',
   '["profile","community:read","community:write","unstream:preferences"]',
   '["http://127.0.0.1:46251/oauth/callback"]', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('unstream-linux', 'unstream-linux', 'Unstream Linux', 'native', 'public', 'none',
   0, 0, 1, '["authorization_code"]', '["code"]',
   '["profile","community:read","community:write","unstream:preferences"]',
   '["http://127.0.0.1:46252/oauth/callback"]', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (clientId) DO NOTHING;

INSERT INTO oauthClientResource (id, clientId, resourceId, createdAt)
VALUES
  ('unstream-macos-community', 'unstream-macos', 'https://community.dottape.dev', CURRENT_TIMESTAMP),
  ('unstream-macos-preferences', 'unstream-macos', 'https://api.unstream.app', CURRENT_TIMESTAMP),
  ('unstream-windows-community', 'unstream-windows', 'https://community.dottape.dev', CURRENT_TIMESTAMP),
  ('unstream-windows-preferences', 'unstream-windows', 'https://api.unstream.app', CURRENT_TIMESTAMP),
  ('unstream-linux-community', 'unstream-linux', 'https://community.dottape.dev', CURRENT_TIMESTAMP),
  ('unstream-linux-preferences', 'unstream-linux', 'https://api.unstream.app', CURRENT_TIMESTAMP)
ON CONFLICT (clientId, resourceId) DO NOTHING;
