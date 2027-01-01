import test from "node:test";
import assert from "node:assert/strict";
import { probeDatabase } from "../lib/health/database.js";

const ENV = { POSTGRES_URL: "postgres://placeholder/db" };

test("an unconfigured database is reported, not probed", async () => {
  let called = false;
  const result = await probeDatabase({
    env: {},
    getPool: () => {
      called = true;
      return { async query() {} };
    },
  });
  assert.equal(result.configured, false);
  assert.equal(result.reachable, false);
  assert.equal(result.code, "DATABASE_NOT_CONFIGURED");
  assert.equal(called, false);
});

test("a configured and answering database is reachable", async () => {
  const result = await probeDatabase({
    env: ENV,
    pool: {
      async query(sql) {
        assert.match(sql, /select 1/i);
        return { rows: [{ ok: 1 }] };
      },
    },
    now: () => 0,
  });
  assert.equal(result.configured, true);
  assert.equal(result.reachable, true);
  assert.equal(result.source, "POSTGRES_URL");
  assert.equal(result.code, "DATABASE_REACHABLE");
});

test("an unreachable database publishes its SQLSTATE, never the driver message", async () => {
  const result = await probeDatabase({
    env: ENV,
    pool: {
      async query() {
        const error = new Error("password=secret host=db.internal");
        error.code = "XX000";
        throw error;
      },
    },
    now: () => 0,
  });
  assert.equal(result.reachable, false);
  assert.equal(result.sqlState, "XX000");
  assert.equal(result.code, "DATABASE_UNREACHABLE");
  assert.equal(JSON.stringify(result).includes("secret"), false);
});

test("a hanging connection times out instead of blocking health", async () => {
  const result = await probeDatabase({
    env: ENV,
    pool: { query: () => new Promise(() => {}) },
    timeoutMs: 20,
  });
  assert.equal(result.reachable, false);
  assert.equal(result.timeout, true);
  assert.equal(result.sqlState, null);
  assert.equal(result.code, "DATABASE_TIMEOUT");
});

test("the probe reports whether the counters migration is applied", async () => {
  const ready = {
    query: async (sql) =>
      String(sql).includes("dahka_ops.counters")
        ? { rows: [{ found: "dahka_ops.counters" }] }
        : { rows: [{ ok: 1 }] },
  };
  const missing = {
    query: async (sql) =>
      String(sql).includes("dahka_ops.counters")
        ? { rows: [{ found: null }] }
        : { rows: [{ ok: 1 }] },
  };
  const env = { DATABASE_URL: "postgres://user:placeholder@db.test:5432/app" };

  assert.equal((await probeDatabase({ env, pool: ready })).countersReady, true);
  assert.equal((await probeDatabase({ env, pool: missing })).countersReady, false);
});
