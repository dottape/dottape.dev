PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY NOT NULL,
  operator TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('node','embed')),
  origin TEXT NOT NULL,
  challenge TEXT,
  deadline INTEGER,
  verified_until INTEGER NOT NULL DEFAULT 0,
  health TEXT CHECK (health IN ('ready','degraded','unreachable')),
  sampled_at INTEGER,
  UNIQUE (origin, purpose)
) STRICT;

CREATE TABLE IF NOT EXISTS editions (
  digest TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  version TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS parties (
  edition TEXT NOT NULL REFERENCES editions,
  local_id TEXT NOT NULL,
  display_name TEXT,
  profile TEXT,
  PRIMARY KEY (edition, local_id)
) STRICT;
CREATE INDEX IF NOT EXISTS by_profile ON parties(profile);

CREATE TABLE IF NOT EXISTS tracks (
  edition TEXT NOT NULL REFERENCES editions,
  side TEXT NOT NULL CHECK (side IN ('A','B')),
  position INTEGER NOT NULL CHECK (position > 0),
  recording TEXT NOT NULL,
  title TEXT NOT NULL,
  PRIMARY KEY (edition, side, position)
) STRICT;
CREATE INDEX IF NOT EXISTS by_recording ON tracks(recording, edition);

CREATE TABLE IF NOT EXISTS credits (
  edition TEXT NOT NULL,
  party TEXT NOT NULL,
  role TEXT NOT NULL,
  work TEXT,
  side TEXT,
  position INTEGER,
  CHECK ((side IS NULL) = (position IS NULL)),
  FOREIGN KEY (edition, party) REFERENCES parties,
  FOREIGN KEY (edition, side, position) REFERENCES tracks
) STRICT;
CREATE INDEX IF NOT EXISTS by_contributor ON credits(edition, party);

CREATE TABLE IF NOT EXISTS archives (
  sha256 TEXT PRIMARY KEY NOT NULL,
  edition TEXT NOT NULL REFERENCES editions,
  representation TEXT,
  codec TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  stream_declared INTEGER NOT NULL CHECK (stream_declared IN (0,1))
) STRICT;
CREATE INDEX IF NOT EXISTS by_edition ON archives(edition);

CREATE TABLE IF NOT EXISTS replicas (
  node TEXT NOT NULL REFERENCES services,
  archive TEXT NOT NULL REFERENCES archives,
  grant_until INTEGER NOT NULL,
  analytics_from INTEGER,
  revision TEXT NOT NULL,
  checked_at INTEGER,
  PRIMARY KEY (node, archive)
) STRICT;
CREATE INDEX IF NOT EXISTS by_archive ON replicas(archive);
