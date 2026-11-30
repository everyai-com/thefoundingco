-- Borrowed from relationship-manager: one row per handle, the cross-source index.
CREATE TABLE IF NOT EXISTS person_identifiers (
  person_id INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('email','phone','name')),
  value TEXT NOT NULL,
  UNIQUE (kind, value)
);
CREATE INDEX IF NOT EXISTS idx_ident_person ON person_identifiers(person_id);
ALTER TABLE people ADD COLUMN tags TEXT NOT NULL DEFAULT '';
