-- v3: Notion-style delete. Backup first, then soft-delete columns.
CREATE TABLE IF NOT EXISTS people_backup_0004 AS SELECT * FROM people;
ALTER TABLE people ADD COLUMN deleted_at TEXT;
ALTER TABLE fields ADD COLUMN deleted_at TEXT;
-- identifiers of people deleted permanently, so re-imports never bring them back
CREATE TABLE IF NOT EXISTS deleted_identities (kind TEXT NOT NULL, value TEXT NOT NULL, at TEXT, PRIMARY KEY (kind, value));
CREATE INDEX IF NOT EXISTS idx_people_deleted ON people(deleted_at);
