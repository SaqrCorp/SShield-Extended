-- The waitlist for SShield's planned Business and Enterprise terms
-- (site/worker/waitlist.mjs). One row per email and feature. Rows are deleted
-- by hand 12 months after their feature opens; invited_at is set by hand when
-- Saqr Tech has written to the address.
CREATE TABLE IF NOT EXISTS waitlist (
  email TEXT NOT NULL,
  feature TEXT NOT NULL,
  tier TEXT NOT NULL,
  company TEXT,
  locale TEXT NOT NULL,
  joined_at INTEGER NOT NULL,
  invited_at INTEGER,
  UNIQUE (email, feature)
);

-- Joins per clock hour, under a keyed hash of the network address ("all" for
-- everyone). Rows older than the last hour are deleted on the next join.
CREATE TABLE IF NOT EXISTS waitlist_limits (
  hour INTEGER NOT NULL,
  who TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (hour, who)
) WITHOUT ROWID;

-- The hash key of the current hour, made on its first join and deleted after
-- it, so an old count cannot be matched to an address.
CREATE TABLE IF NOT EXISTS waitlist_salts (
  hour INTEGER PRIMARY KEY,
  salt TEXT NOT NULL
);
