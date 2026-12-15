-- An account's handle is independent of its existing display name and login methods.
CREATE TABLE IF NOT EXISTS community_usernames (
  account_id TEXT NOT NULL PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  username TEXT NOT NULL UNIQUE CHECK (
    length(username) BETWEEN 3 AND 24 AND
    username GLOB '[a-z]*' AND username NOT GLOB '*[^a-z0-9_]*' AND
    instr(username, char(0)) = 0
  ),
  claimed_at INTEGER NOT NULL,
  -- Owner-only data. Neither contact field is a login identifier.
  roles TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(roles) AND json_type(roles) = 'array'),
  contact_email TEXT NOT NULL DEFAULT '' CHECK (length(contact_email) <= 254),
  contact_url TEXT NOT NULL DEFAULT '' CHECK (length(contact_url) <= 400)
);
