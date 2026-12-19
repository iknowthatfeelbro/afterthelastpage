CREATE TABLE IF NOT EXISTS community_posts (
 id TEXT PRIMARY KEY,
 scope TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('review','comment','opinion','confession','suggestion')),
 nickname TEXT NOT NULL,
 body TEXT NOT NULL,
 spoiler INTEGER NOT NULL CHECK(spoiler IN (0,1)),
 rating INTEGER CHECK(rating BETWEEN 1 AND 5),
 spice INTEGER CHECK(spice BETWEEN 1 AND 5),
 emotion INTEGER CHECK(emotion BETWEEN 1 AND 5),
 appeal INTEGER CHECK(appeal BETWEEN 1 AND 5),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 created_at TEXT NOT NULL,
 moderated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_community_scope_status_date ON community_posts(scope,status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_status_date ON community_posts(status,created_at);
CREATE TABLE IF NOT EXISTS community_votes (
 poll TEXT NOT NULL,
 voter TEXT NOT NULL,
 choice TEXT NOT NULL,
 created_at TEXT NOT NULL,
 PRIMARY KEY(poll,voter)
);
CREATE TABLE IF NOT EXISTS community_reports (
 post_id TEXT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
 reporter TEXT NOT NULL,
 created_at TEXT NOT NULL,
 PRIMARY KEY(post_id,reporter)
);
CREATE TABLE IF NOT EXISTS community_limits (
 key TEXT PRIMARY KEY,
 day TEXT NOT NULL,
 used INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_community_limit_day ON community_limits(day);
