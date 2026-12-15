-- Receipts live in the database so the app needs no separate file storage when hosted.
CREATE TABLE attachments (
  id          TEXT PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  mime        TEXT NOT NULL,
  data        BLOB NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
