-- Separate from publication grants and analytics. Times are UTC milliseconds.
CREATE TABLE IF NOT EXISTS node_applications (
  id TEXT PRIMARY KEY NOT NULL,
  account TEXT NOT NULL,
  origin TEXT NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending','review','approved','withdrawn','rejected','revoked','expired')),
  revision INTEGER NOT NULL DEFAULT 1,
  created INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  challenge_hash TEXT,
  challenge_until INTEGER,
  issued INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 1,
  checking INTEGER,
  reason TEXT,
  pricing TEXT,
  checked INTEGER,
  reviewer TEXT,
  decided INTEGER,
  closed INTEGER,
  closed_by TEXT
) STRICT;
CREATE UNIQUE INDEX IF NOT EXISTS one_candidate_origin ON node_applications(origin)
  WHERE status IN ('pending','review','approved');
CREATE INDEX IF NOT EXISTS candidate_account ON node_applications(account,created);
CREATE INDEX IF NOT EXISTS candidate_expiry ON node_applications(status,expires);
CREATE INDEX IF NOT EXISTS candidate_attempt ON node_applications(origin,issued);

-- An enrollment is a service only. No replica, publication grant or counting key.
CREATE TRIGGER IF NOT EXISTS enroll_candidate AFTER UPDATE OF status ON node_applications
WHEN OLD.status='review' AND NEW.status='approved'
BEGIN
  INSERT INTO services(id,operator,purpose,origin,verified_until)
    VALUES('candidate-'||NEW.id,NEW.name,'node',NEW.origin,NEW.expires);
END;
CREATE TRIGGER IF NOT EXISTS close_candidate AFTER UPDATE OF status ON node_applications
WHEN OLD.status='approved' AND NEW.status IN ('revoked','withdrawn','expired')
BEGIN
  UPDATE services SET verified_until=0,health=NULL,sampled_at=NULL WHERE id='candidate-'||OLD.id;
  DELETE FROM services WHERE id='candidate-'||OLD.id AND NOT EXISTS
    (SELECT 1 FROM replicas WHERE node='candidate-'||OLD.id);
END;
