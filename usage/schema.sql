CREATE TABLE IF NOT EXISTS signals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor_id TEXT NOT NULL,
  run_id TEXT NOT NULL,
  received_at INTEGER NOT NULL,
  country TEXT,
  device_type TEXT,
  os TEXT,
  browser TEXT,
  app_version TEXT,
  stats TEXT NOT NULL,
  CHECK (json_valid(stats))
);

CREATE INDEX IF NOT EXISTS signals_visitor_received ON signals (visitor_id, received_at);

CREATE INDEX IF NOT EXISTS signals_run_received ON signals (run_id, received_at);
