-- Idempotent; never drops or truncates.
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  password_set_at TIMESTAMPTZ,
  failed_logins INT NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Games: feed_* columns are owned by the importer, manual_* by people.
-- The importer never writes manual_* or rows with origin='manual'.
CREATE TABLE IF NOT EXISTS games (
  id BIGSERIAL PRIMARY KEY,
  origin TEXT NOT NULL CHECK (origin IN ('feed','manual')),
  sport TEXT NOT NULL,
  season TEXT NOT NULL,
  source TEXT,              -- feed source URL (e.g. lcssports schedule page)
  source_id TEXT,           -- id at the source
  source_file TEXT,
  source_checked_at TIMESTAMPTZ,
  feed_data JSONB,          -- full original feed record, verbatim
  manual_data JSONB NOT NULL DEFAULT '{}'::jsonb,  -- hand-entered field overrides
  manual_updated_by TEXT,
  manual_updated_at TIMESTAMPTZ,
  version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (origin = 'manual' OR (source_id IS NOT NULL AND feed_data IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS games_feed_key ON games (sport, season, source_id) WHERE origin = 'feed';
CREATE TABLE IF NOT EXISTS game_revisions (
  id BIGSERIAL PRIMARY KEY,
  game_id BIGINT NOT NULL REFERENCES games(id),
  version INT NOT NULL,
  manual_data JSONB NOT NULL,
  actor TEXT NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS schedule_overrides (
  id BIGSERIAL PRIMARY KEY,
  sport TEXT NOT NULL,
  season TEXT NOT NULL,
  game_date DATE NOT NULL,
  opponent TEXT NOT NULL,
  status TEXT,
  provenance TEXT,
  confirmed_at TIMESTAMPTZ,
  payload JSONB NOT NULL,
  source_file TEXT,
  UNIQUE (sport, season, game_date, opponent)
);
-- Whole-file snapshots of the public feeds (append only).
CREATE TABLE IF NOT EXISTS feed_snapshots (
  id BIGSERIAL PRIMARY KEY,
  file TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  season TEXT,
  generated_at TIMESTAMPTZ,
  data JSONB NOT NULL,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (file, sha256)
);
CREATE TABLE IF NOT EXISTS import_runs (
  id BIGSERIAL PRIMARY KEY,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  summary JSONB NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_log (
  id BIGSERIAL PRIMARY KEY,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor TEXT,
  action TEXT NOT NULL,
  detail JSONB
);

-- Read-model of the public feed and embedded desk data. Importer-owned; manual data lives in data_overrides.
CREATE TABLE IF NOT EXISTS data_records (
  id BIGSERIAL PRIMARY KEY,
  dataset TEXT NOT NULL,
  sport TEXT NOT NULL,
  season TEXT NOT NULL,
  team TEXT NOT NULL DEFAULT '',
  key TEXT NOT NULL,
  game_date DATE,
  opponent TEXT,
  source TEXT,
  source_file TEXT NOT NULL,
  source_checked_at TIMESTAMPTZ,
  status TEXT,                -- ok | error | unconfirmed | published-with-gaps ... as reported by the source file
  payload JSONB NOT NULL,
  content_hash TEXT NOT NULL,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (dataset, sport, season, team, key)
);
CREATE INDEX IF NOT EXISTS data_records_lookup ON data_records (dataset, sport, season);
CREATE TABLE IF NOT EXISTS data_overrides (
  id BIGSERIAL PRIMARY KEY,
  dataset TEXT NOT NULL,
  sport TEXT NOT NULL,
  season TEXT NOT NULL,
  team TEXT NOT NULL DEFAULT '',
  key TEXT NOT NULL,
  patch JSONB NOT NULL,
  deleted BOOLEAN NOT NULL DEFAULT false,
  version INT NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (dataset, sport, season, team, key)
);
CREATE TABLE IF NOT EXISTS data_override_revisions (
  id BIGSERIAL PRIMARY KEY,
  override_id BIGINT NOT NULL REFERENCES data_overrides(id),
  version INT NOT NULL,
  patch JSONB NOT NULL,
  deleted BOOLEAN NOT NULL,
  actor TEXT NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS refresh_runs (
  id BIGSERIAL PRIMARY KEY,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,
  trigger TEXT NOT NULL,
  status TEXT NOT NULL,
  source_commit TEXT,
  source_commit_at TIMESTAMPTZ,
  files JSONB NOT NULL DEFAULT '{}'::jsonb,
  drift JSONB,
  import_summary JSONB,
  error TEXT
);
