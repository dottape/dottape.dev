-- Transient, domain-only UTC counters. Never store a link, route, country or IP here.
CREATE TABLE IF NOT EXISTS obs_referral_day (
  start INTEGER NOT NULL,
  domain TEXT NOT NULL CHECK(length(domain) <= 64),
  requests INTEGER NOT NULL CHECK(requests > 0),
  PRIMARY KEY(start,domain)
) STRICT;
