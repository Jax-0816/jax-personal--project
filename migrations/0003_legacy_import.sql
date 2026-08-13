CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Written only after the idempotent browser-data import succeeds.
-- Reserved marker key: legacy_import_completed_at
