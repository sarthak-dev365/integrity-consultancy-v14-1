-- Domain migration reference (auth tables managed by Better Auth migration).
CREATE TABLE IF NOT EXISTS ic_records (id TEXT PRIMARY KEY, kind TEXT NOT NULL, owner_id TEXT, related_id TEXT, unique_key TEXT UNIQUE, title TEXT NOT NULL, status TEXT NOT NULL, data TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT);
CREATE INDEX IF NOT EXISTS ic_kind_status ON ic_records(kind,status,deleted_at);
CREATE UNIQUE INDEX IF NOT EXISTS ic_profile_owner ON ic_records(owner_id) WHERE kind='profile';
CREATE INDEX IF NOT EXISTS ic_owner_kind ON ic_records(owner_id,kind);
CREATE INDEX IF NOT EXISTS ic_related ON ic_records(related_id);
CREATE TABLE IF NOT EXISTS ic_audit (id TEXT PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ic_rate_limits (bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL);

-- Website Studio managed public content and media
CREATE TABLE IF NOT EXISTS ic_site_state (id TEXT PRIMARY KEY, draft TEXT NOT NULL, published TEXT NOT NULL, draft_rev INTEGER NOT NULL, published_rev INTEGER NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ic_site_versions (id TEXT PRIMARY KEY, revision INTEGER NOT NULL UNIQUE, config TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ic_site_media (id TEXT PRIMARY KEY, name TEXT NOT NULL, data TEXT NOT NULL, created_at TEXT NOT NULL);
