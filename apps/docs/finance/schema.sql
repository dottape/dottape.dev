-- Private D1 database. Scope is a digest of the reporting perimeter, never a credential.
CREATE TABLE IF NOT EXISTS finance_reports (
  scope TEXT PRIMARY KEY,
  revision INTEGER NOT NULL,
  updated INTEGER NOT NULL,
  snapshot TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS mint_receipts (
  scope TEXT NOT NULL,
  tx TEXT NOT NULL,
  height INTEGER NOT NULL,
  occurred INTEGER NOT NULL,
  wei TEXT NOT NULL,
  eur_cents_per_eth INTEGER NOT NULL,
  PRIMARY KEY (scope, tx)
);
CREATE TABLE IF NOT EXISTS funded_tokens (
  scope TEXT NOT NULL,
  token TEXT NOT NULL,
  tx TEXT NOT NULL,
  PRIMARY KEY (scope, token),
  FOREIGN KEY (scope, tx) REFERENCES mint_receipts(scope, tx)
);
