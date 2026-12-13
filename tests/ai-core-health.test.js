import test from "node:test";
import assert from "node:assert/strict";
import { handleHealth } from "../lib/ai-core/health.js";

test("reports registry-only when no database is configured", async () => {
  const response = await handleHealth({ env: {}, getPool: () => ({}) });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.mode, "registry-only");
  assert.equal(body.databaseConfigured, false);
  assert.equal(body.taskPersistenceAvailable, false);
});

test("reports ok when the schema is present", async () => {
  const response = await handleHealth({
    env: {
      DATABASE_URL: "postgres://u:p@example.test/db",
      AI_CORE_DATABASE_ENABLED: "true",
    },
    getPool: () => ({
      query: async () => ({ rows: [{ tasks_table: true, audit_table: true }] }),
    }),
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.status, "ok");
  assert.equal(body.schemaReady, true);
  assert.equal(body.taskPersistenceAvailable, true);
});

test("reports degraded when the schema is missing", async () => {
  const response = await handleHealth({
    env: { DATABASE_URL: "postgres://u:p@example.test/db" },
    getPool: () => ({
      query: async () => ({ rows: [{ tasks_table: true, audit_table: false }] }),
    }),
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.status, "degraded");
  assert.equal(body.taskPersistenceAvailable, false);
});

test("reports degraded 503 when the pool or query fails", async () => {
  const poolThrows = await handleHealth({
    env: { DATABASE_URL: "postgres://u:p@example.test/db" },
    getPool: () => {
      throw new Error("no pool");
    },
  });
  assert.equal(poolThrows.status, 503);

  const queryThrows = await handleHealth({
    env: { DATABASE_URL: "postgres://u:p@example.test/db" },
    getPool: () => ({
      query: async () => {
        throw new Error("down");
      },
    }),
  });
  assert.equal(queryThrows.status, 503);
  assert.equal((await queryThrows.json()).databaseConnected, false);
});
