-- CURSE_KNOWLEDGE — initial schema
--
-- Two tables, no user accounts, no personal data. Deliberately so: with
-- nothing identifying stored anywhere, the site never becomes a Data
-- Fiduciary under India's DPDP Act, so there is no obligation to publish a
-- named grievance contact — which would have unmasked the operator.
--
-- The design constraint that shapes this file is D1's billing model: a "row
-- read" is a row SCANNED, not returned. SELECT COUNT(*) over a table of
-- individual reaction events would scan every row on every page view and
-- burn through the 5,000,000 reads/day free allowance. So reaction totals
-- are denormalised into counters that are read by primary key. COUNT(*) must
-- never appear in a query this Worker runs.

-- One row per (post, reaction kind). Reading a post's totals is a primary-key
-- range scan over at most one row per reaction kind.
--
-- WITHOUT ROWID: the primary key IS the table, so there is no second B-tree
-- to keep in step and each upsert touches one structure instead of two.
-- STRICT: SQLite rejects a value of the wrong type instead of silently
-- coercing it, so a bug cannot land the string "1" in a counter column.
CREATE TABLE IF NOT EXISTS reactions (
  slug  TEXT    NOT NULL,
  kind  TEXT    NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (slug, kind)
) STRICT, WITHOUT ROWID;

-- Private feedback. Visible only to the operator; never rendered on the site,
-- so there is no path from this table to a public page.
--
-- There is no ip, no user_agent and no contact column. The omissions are the
-- point. Storing an IP address would make this personal data and reintroduce
-- exactly the legal exposure the no-accounts decision removed. A contact field
-- is pointless while replying is impossible anyway: sending mail to an
-- arbitrary address needs either a paid Workers plan or a verified sending
-- domain, and there is no custom domain yet.
CREATE TABLE IF NOT EXISTS feedback (
  id         INTEGER PRIMARY KEY,
  created_at INTEGER NOT NULL,          -- unix epoch milliseconds
  slug       TEXT,                      -- post it refers to; NULL for general
  body       TEXT    NOT NULL,
  status     TEXT    NOT NULL DEFAULT 'new'
) STRICT;

-- Supports the only query the operator runs: unread feedback, newest first.
-- Without it that read would scan the whole table.
CREATE INDEX IF NOT EXISTS idx_feedback_status_created
  ON feedback (status, created_at DESC);
