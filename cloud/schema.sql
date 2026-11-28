PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS demo_users (
  id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, key_hash TEXT NOT NULL,
  hospital TEXT NOT NULL, persona TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS demo_users_expiry ON demo_users(expires);
CREATE TABLE IF NOT EXISTS demo_sessions (
  token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES demo_users(id) ON DELETE CASCADE,
  csrf TEXT NOT NULL, created INTEGER NOT NULL, last_seen INTEGER NOT NULL, expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS demo_sessions_user ON demo_sessions(user_id, created);
CREATE INDEX IF NOT EXISTS demo_sessions_expiry ON demo_sessions(expires);
CREATE TABLE IF NOT EXISTS demo_rates (id TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS demo_rates_expiry ON demo_rates(expires);
