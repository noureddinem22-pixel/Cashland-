-- Fixed-window counters for the quotas that are sold: Pro fair use, monthly API
-- metering. Upstash Redis stays the preferred backend; this table is the fallback
-- that makes the caps true on a deployment that only has PostgreSQL.
CREATE SCHEMA IF NOT EXISTS dahka_ops;

CREATE TABLE IF NOT EXISTS dahka_ops.counters (
  key TEXT PRIMARY KEY,
  value BIGINT NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_dahka_ops_counters_expires_at
  ON dahka_ops.counters (expires_at);

ALTER TABLE dahka_ops.counters ENABLE ROW LEVEL SECURITY;
