CREATE TABLE IF NOT EXISTS ic_upload_tickets (
  id TEXT PRIMARY KEY, actor TEXT NOT NULL, purpose TEXT NOT NULL,
  payload TEXT NOT NULL, expires_at TEXT NOT NULL, state TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ic_upload_expiry ON ic_upload_tickets(expires_at,state);
