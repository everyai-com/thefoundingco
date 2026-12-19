-- Imported People IDs can change on reseed. Pin source identities instead.
CREATE TABLE IF NOT EXISTS meetup_imports (
  response_id INTEGER PRIMARY KEY,
  email TEXT NOT NULL,
  phone TEXT NOT NULL
);
