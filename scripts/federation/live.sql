-- Aggregate in UTC, never write an individual event or a listener key.
-- A blank side and position zero always mean an archive delivery.
CREATE TABLE IF NOT EXISTS live_counts (
  grain TEXT NOT NULL CHECK (grain IN ('hour','day','month')),
  bucket TEXT NOT NULL,
  archive TEXT NOT NULL,
  node TEXT NOT NULL,
  side TEXT NOT NULL,
  position INTEGER NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  CHECK ((side='' AND position=0) OR (side IN ('A','B') AND position>0)),
  PRIMARY KEY(grain,bucket,archive,node,side,position)
) STRICT;
