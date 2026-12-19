CREATE TABLE IF NOT EXISTS editorial_entries (
 id TEXT PRIMARY KEY,
 kind TEXT NOT NULL CHECK(kind IN ('book','article','release')),
 status TEXT NOT NULL CHECK(status IN ('draft','published','archived')),
 title TEXT NOT NULL, author TEXT NOT NULL, summary TEXT NOT NULL,
 body TEXT NOT NULL, meta TEXT NOT NULL, image_mime TEXT, image_data TEXT,
 publish_at TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_editorial_visibility ON editorial_entries(status,publish_at,kind);
