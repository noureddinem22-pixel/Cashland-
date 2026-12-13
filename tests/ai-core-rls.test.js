import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SQL = readFileSync(
  new URL("../db/migrations/0001_ai_core_tenant_runtime.sql", import.meta.url),
  "utf8",
);

const TENANT_TABLES = [
  "tenants",
  "tenant_memberships",
  "projects",
  "tasks",
  "approvals",
  "agent_runs",
  "audit_events",
];

test("every tenant table has forced row-level security", () => {
  for (const table of TENANT_TABLES) {
    assert.match(
      SQL,
      new RegExp(`ALTER TABLE dahka\\.${table} ENABLE ROW LEVEL SECURITY;`),
      `${table} must enable RLS`,
    );
    assert.match(
      SQL,
      new RegExp(`ALTER TABLE dahka\\.${table} FORCE ROW LEVEL SECURITY;`),
      `${table} must force RLS for the table owner`,
    );
    assert.match(
      SQL,
      new RegExp(`CREATE POLICY [^;]+ ON dahka\\.${table}`),
      `${table} must define an isolation policy`,
    );
  }
});

test("tenant context is fail-closed when unset", () => {
  assert.match(
    SQL,
    /current_setting\('dahka\.tenant_id', true\)/,
    "tenant context must be read with missing_ok",
  );
  assert.match(
    SQL,
    /NULLIF\(current_setting\('dahka\.tenant_id', true\),''\)::uuid/,
    "empty tenant context must become NULL",
  );
  assert.match(SQL, /audit_events_immutable/, "audit events must be append-only");
});
