-- Messages from the in-app feedback form (POST /feedback).
-- Anonymous: no IP addresses, no browser ids.
CREATE TABLE IF NOT EXISTS feedback (
  id         TEXT PRIMARY KEY,   -- crypto.randomUUID()
  created_at TEXT NOT NULL,      -- server ISO timestamp
  message    TEXT NOT NULL,
  page       TEXT NOT NULL       -- path of the screen it was sent from
);
CREATE INDEX IF NOT EXISTS feedback_created ON feedback (created_at);
