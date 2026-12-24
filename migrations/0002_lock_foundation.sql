-- NIGHTFORGE LOCK foundation.
-- One active registered device per account; revocation is immediate for new sessions.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS pack_licenses (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  pack_id TEXT NOT NULL,
  license_status TEXT NOT NULL DEFAULT 'active'
    CHECK (license_status IN ('active', 'suspended', 'revoked', 'expired')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  starts_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at TEXT,
  revoked_at TEXT,
  UNIQUE (user_id, pack_id)
);
CREATE INDEX IF NOT EXISTS idx_pack_licenses_user_status
  ON pack_licenses(user_id, license_status);
CREATE INDEX IF NOT EXISTS idx_pack_licenses_pack
  ON pack_licenses(pack_id);

CREATE TABLE IF NOT EXISTS registered_devices (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_public_key TEXT NOT NULL,
  device_key_algorithm TEXT NOT NULL DEFAULT 'Ed25519'
    CHECK (device_key_algorithm = 'Ed25519'),
  device_name TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  last_seen_at TEXT,
  revoked_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_registered_devices_one_active_per_user
  ON registered_devices(user_id)
  WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_registered_devices_user
  ON registered_devices(user_id);

CREATE TABLE IF NOT EXISTS launcher_sessions (
  id TEXT PRIMARY KEY NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL REFERENCES registered_devices(id) ON DELETE CASCADE,
  pack_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at TEXT NOT NULL,
  last_seen_at TEXT,
  revoked_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_launcher_sessions_user
  ON launcher_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_launcher_sessions_device
  ON launcher_sessions(device_id);
CREATE INDEX IF NOT EXISTS idx_launcher_sessions_expiry
  ON launcher_sessions(expires_at);

CREATE TABLE IF NOT EXISTS lock_audit_events (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  device_id TEXT REFERENCES registered_devices(id) ON DELETE SET NULL,
  pack_id TEXT,
  event_type TEXT NOT NULL,
  result TEXT NOT NULL CHECK (result IN ('allowed', 'denied', 'info')),
  details_json TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_lock_audit_user_time
  ON lock_audit_events(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_lock_audit_event_time
  ON lock_audit_events(event_type, created_at);


-- Short-lived, single-use challenges prevent replay of device signatures.
CREATE TABLE IF NOT EXISTS lock_challenges (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  challenge_hash TEXT NOT NULL UNIQUE,
  public_key_hash TEXT NOT NULL,
  purpose TEXT NOT NULL
    CHECK (purpose IN ('device_enroll', 'device_replace', 'launch_authorize', 'heartbeat')),
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_lock_challenges_user_expiry
  ON lock_challenges(user_id, expires_at);
