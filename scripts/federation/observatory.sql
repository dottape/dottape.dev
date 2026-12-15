-- Additive, replayable. Each payload is a bounded array of public numbers and
-- approved labels for one property, source and UTC bucket. No raw API bodies.
CREATE TABLE IF NOT EXISTS obs_buckets (
  source TEXT NOT NULL, property TEXT NOT NULL,
  grain TEXT NOT NULL CHECK(grain IN ('raw','hour','day','month')),
  start INTEGER NOT NULL, collected INTEGER NOT NULL, published INTEGER NOT NULL,
  payload TEXT NOT NULL CHECK(json_valid(payload) AND length(payload)<=100000),
  dirty INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY(source,property,grain,start)
) STRICT;
CREATE INDEX IF NOT EXISTS obs_window ON obs_buckets(grain,start);
CREATE INDEX IF NOT EXISTS obs_pending ON obs_buckets(grain,start) WHERE dirty=1;
CREATE TABLE IF NOT EXISTS obs_jobs (
  source TEXT NOT NULL, property TEXT NOT NULL, attempted INTEGER NOT NULL,
  success INTEGER, due INTEGER NOT NULL, failures INTEGER NOT NULL DEFAULT 0,
  state TEXT NOT NULL, PRIMARY KEY(source,property)
) STRICT;
CREATE TABLE IF NOT EXISTS obs_incidents (
  property TEXT NOT NULL, id TEXT NOT NULL, source TEXT NOT NULL, title TEXT NOT NULL,
  start INTEGER NOT NULL, end INTEGER, status TEXT NOT NULL, url TEXT NOT NULL,
  updated INTEGER NOT NULL, kind TEXT NOT NULL, PRIMARY KEY(property,id)
) STRICT;
CREATE INDEX IF NOT EXISTS obs_incident_time ON obs_incidents(updated DESC);
