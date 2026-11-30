CREATE TABLE IF NOT EXISTS people (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  org TEXT,
  linkedin TEXT,
  location TEXT,
  notes TEXT DEFAULT ''
);
CREATE TABLE IF NOT EXISTS person_categories (
  person_id INTEGER NOT NULL,
  category TEXT NOT NULL,
  PRIMARY KEY (person_id, category)
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  date TEXT
);
-- one row per appearance of a person in a source file
CREATE TABLE IF NOT EXISTS appearances (
  id INTEGER PRIMARY KEY,
  person_id INTEGER NOT NULL,
  source TEXT NOT NULL,
  event_id INTEGER,
  status TEXT,
  detail TEXT -- JSON of the useful columns
);
CREATE INDEX IF NOT EXISTS idx_app_person ON appearances(person_id);
CREATE INDEX IF NOT EXISTS idx_cat ON person_categories(category);
