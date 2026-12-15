CREATE TABLE IF NOT EXISTS community_comments (
  id TEXT PRIMARY KEY,
  account_id TEXT REFERENCES user(id),
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('checking','pending','published','reported','rejected','removed')),
  reason TEXT,
  reviewer TEXT REFERENCES user(id),
  reviewed_at INTEGER,
  source TEXT NOT NULL DEFAULT 'site' CHECK(source IN ('site','github')),
  direct INTEGER NOT NULL DEFAULT 0,
  github_id TEXT UNIQUE,
  github_author TEXT,
  github_url TEXT,
  github_hash TEXT,
  parent_id TEXT REFERENCES community_comments(id),
  mirror TEXT NOT NULL DEFAULT 'idle' CHECK(mirror IN ('idle','sending','uncertain'))
);
CREATE INDEX IF NOT EXISTS community_thread ON community_comments(status, created_at);
CREATE INDEX IF NOT EXISTS community_activity ON community_comments(account_id, created_at);
CREATE TABLE IF NOT EXISTS community_reports (
  comment_id TEXT NOT NULL REFERENCES community_comments(id),
  reporter TEXT NOT NULL REFERENCES user(id),
  created_at INTEGER NOT NULL,
  PRIMARY KEY(comment_id, reporter)
);
CREATE INDEX IF NOT EXISTS community_reports_activity ON community_reports(reporter, created_at);
CREATE TRIGGER IF NOT EXISTS community_hide_reported AFTER INSERT ON community_reports
BEGIN
  UPDATE community_comments SET status = 'reported', reason = 'report' WHERE id = NEW.comment_id;
END;
