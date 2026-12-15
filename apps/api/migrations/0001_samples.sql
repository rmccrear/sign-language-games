-- Signer-capture takes (POST /samples). One row per take; frames live in take_json.
-- Landmarks only: no video, no images, no IP addresses.
CREATE TABLE IF NOT EXISTS samples (
  id            TEXT PRIMARY KEY,           -- crypto.randomUUID()
  created_at    TEXT NOT NULL,              -- server ISO timestamp
  letter        TEXT NOT NULL,              -- A-Z
  label         TEXT NOT NULL,              -- good | mistake
  source        TEXT NOT NULL,              -- camera | simulated
  signer_id     TEXT,                       -- anonymous browser id
  fluency       TEXT,
  dominant_hand TEXT,
  frame_count   INTEGER NOT NULL,
  take_json     TEXT NOT NULL               -- validated SampleTake JSON
);
CREATE INDEX IF NOT EXISTS samples_letter ON samples (letter, label);
CREATE INDEX IF NOT EXISTS samples_created ON samples (created_at);
