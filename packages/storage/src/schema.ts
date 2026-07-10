/**
 * SQLite schema for Claude Status.
 * Tables are created idempotently on startup via runMigrations().
 */

export const SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS providers (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  type         TEXT NOT NULL DEFAULT 'api',
  status       TEXT NOT NULL DEFAULT 'healthy',
  uptime       REAL NOT NULL DEFAULT 100,
  api_key      TEXT,
  api_url      TEXT,
  last_checked INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS models (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  input_cost  REAL NOT NULL DEFAULT 0,
  output_cost REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS requests (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  ts            INTEGER NOT NULL,
  provider_id   TEXT NOT NULL,
  model_id      TEXT NOT NULL,
  duration_ms   REAL NOT NULL DEFAULT 0,
  tokens_in     INTEGER NOT NULL DEFAULT 0,
  tokens_out    INTEGER NOT NULL DEFAULT 0,
  cost          REAL NOT NULL DEFAULT 0,
  is_error      INTEGER NOT NULL DEFAULT 0,
  error_type    TEXT,
  error_message TEXT
);
CREATE INDEX IF NOT EXISTS idx_requests_ts ON requests(ts);
CREATE INDEX IF NOT EXISTS idx_requests_provider ON requests(provider_id);
CREATE INDEX IF NOT EXISTS idx_requests_model ON requests(model_id);

CREATE TABLE IF NOT EXISTS health_checks (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  provider_id TEXT NOT NULL,
  ts          INTEGER NOT NULL,
  ok          INTEGER NOT NULL DEFAULT 0,
  latency_ms  REAL,
  status_code INTEGER,
  error       TEXT
);
CREATE INDEX IF NOT EXISTS idx_health_provider_ts ON health_checks(provider_id, ts);

CREATE TABLE IF NOT EXISTS storage_samples (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  ts         INTEGER NOT NULL,
  total_size INTEGER NOT NULL,
  used_size  INTEGER NOT NULL,
  file_count INTEGER NOT NULL DEFAULT 0,
  cache_size INTEGER NOT NULL DEFAULT 0,
  db_size    INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_storage_ts ON storage_samples(ts);

CREATE TABLE IF NOT EXISTS plugins (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  version      TEXT NOT NULL DEFAULT '1.0.0',
  status       TEXT NOT NULL DEFAULT 'active',
  health       REAL NOT NULL DEFAULT 100,
  error_count  INTEGER NOT NULL DEFAULT 0,
  last_checked INTEGER NOT NULL,
  config       TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS plugin_logs (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  plugin_id TEXT NOT NULL,
  ts        INTEGER NOT NULL,
  level     TEXT NOT NULL DEFAULT 'info',
  message   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS plugin_metrics (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  plugin_id      TEXT NOT NULL,
  ts             INTEGER NOT NULL,
  execution_time REAL NOT NULL DEFAULT 0,
  error_count    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS config (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS alerts (
  id              TEXT PRIMARY KEY,
  title           TEXT NOT NULL,
  description     TEXT NOT NULL DEFAULT '',
  severity        TEXT NOT NULL DEFAULT 'info',
  status          TEXT NOT NULL DEFAULT 'active',
  source          TEXT NOT NULL DEFAULT 'system',
  timestamp       INTEGER NOT NULL,
  acknowledged_by TEXT,
  resolved_at     INTEGER
);

CREATE TABLE IF NOT EXISTS logs (
  id        TEXT PRIMARY KEY,
  ts        INTEGER NOT NULL,
  level     TEXT NOT NULL DEFAULT 'info',
  message   TEXT NOT NULL,
  source    TEXT NOT NULL DEFAULT 'system',
  metadata  TEXT
);
CREATE INDEX IF NOT EXISTS idx_logs_ts ON logs(ts);

CREATE TABLE IF NOT EXISTS events (
  id        TEXT PRIMARY KEY,
  ts        INTEGER NOT NULL,
  type      TEXT NOT NULL DEFAULT 'info',
  source    TEXT NOT NULL DEFAULT 'system',
  message   TEXT NOT NULL,
  metadata  TEXT
);
CREATE INDEX IF NOT EXISTS idx_events_ts ON events(ts);
`;
