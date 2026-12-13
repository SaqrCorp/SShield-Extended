-- The waitlist sends its own emails through Wasl (site/worker/waitlist.mjs,
-- the signed API under /waitlist/api/). One row per email and feature, with a
-- random token for its confirm and leave links:
--
--   unconfirmed  joined; Wasl mails the confirm link once (confirm_mailed_at).
--                Deleted 7 days after that mail; never before it, however
--                long the mail waits for Wasl.
--   confirmed    the confirm link was opened. Wasl mails it once when its
--                feature is open in waitlist/features.json (notified_at).
--   notified     deleted 12 months after notified_at.
--
-- The tier, the company and the hand-set invited_at of 0001 are dropped. Rows
-- from before this migration keep their email, feature, language and date and
-- start unconfirmed, so each gets the confirm mail; their token is 32 random
-- bytes in hex (new rows use base64url; both are only looked up). The id is
-- AUTOINCREMENT so a job id Wasl holds never names a newer row.
ALTER TABLE waitlist RENAME TO waitlist_0001;

CREATE TABLE waitlist (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  feature TEXT NOT NULL,
  lang TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'unconfirmed' CHECK (state IN ('unconfirmed', 'confirmed', 'notified')),
  token TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  confirm_mailed_at INTEGER,
  notified_at INTEGER,
  UNIQUE (email, feature)
);

INSERT INTO waitlist (email, feature, lang, state, token, created_at)
  SELECT email, feature, locale, 'unconfirmed', lower(hex(randomblob(32))), joined_at FROM waitlist_0001;

DROP TABLE waitlist_0001;

CREATE INDEX waitlist_state ON waitlist (state, created_at);

-- The sha256 of each signed text of Wasl's requests already answered
-- ("<method> <path+query> <seconds> <sha256 of body>", the query with Wasl's
-- random n), kept 10 minutes (twice the 5 minutes a signature is valid), so a
-- captured request cannot be sent again.
CREATE TABLE IF NOT EXISTS waitlist_api_seen (
  signed TEXT PRIMARY KEY,
  at INTEGER NOT NULL
) WITHOUT ROWID;
