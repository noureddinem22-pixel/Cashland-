import test from "node:test";
import assert from "node:assert/strict";
import { createAppRunsRepository, validateAppRunInput } from "../lib/apps/runs.js";

const TENANT = "2c1f7e21-2a7b-4a2d-8d55-3a4b8c2f9e10";
const RUN_ID = "9f1c2d3e-4a5b-4c6d-8e7f-0a1b2c3d4e5f";
const baseRun = {
  tenantId: TENANT,
  actorSubject: "user:123",
  appSlug: "dahka-fin-log",
  appVersion: "1",
  status: "succeeded",
  input: { amount: 100 },
  output: { margin: 20 },
  durationMs: 12,
  requestId: "req-1",
};

function makePool(config = {}) {
  const calls = [];
  let connected = false;
  const client = {
    calls,
    async query(sql, params) {
      calls.push({ sql, params });
      if (config.failOn && sql.includes(config.failOn.match)) {
        const error = new Error("db error");
        error.code = config.failOn.code;
        throw error;
      }
      if (/^\s*(BEGIN|COMMIT|ROLLBACK)/i.test(sql)) return { rows: [] };
      if (sql.includes("set_config")) return { rows: [] };
      if (sql.includes("FROM dahka.tenants")) {
        return { rows: config.role ? [{ role: config.role }] : [] };
      }
      if (sql.includes("INSERT INTO dahka.app_runs")) {
        return { rows: config.insertRows ?? [] };
      }
      if (sql.includes("FROM dahka.app_runs")) {
        return { rows: config.listRows ?? [] };
      }
      return { rows: [] };
    },
    async release() {},
  };
  return {
    get connected() {
      return connected;
    },
    async connect() {
      if (config.connectError) throw new Error("pool unavailable");
      connected = true;
      return client;
    },
    client,
  };
}

function repository(pool) {
  return createAppRunsRepository({ getPool: () => pool });
}

test("run input is validated before the database is touched", async () => {
  const pool = makePool();
  const runs = repository(pool);

  await assert.rejects(runs.record({ ...baseRun, tenantId: "nope" }), {
    code: "INVALID_TENANT_ID",
  });
  await assert.rejects(runs.record({ ...baseRun, actorSubject: "" }), {
    code: "INVALID_ACTOR_SUBJECT",
  });
  await assert.rejects(runs.record({ ...baseRun, appSlug: "unknown-app" }), {
    code: "INVALID_APP_SLUG",
  });
  await assert.rejects(runs.record({ ...baseRun, appVersion: "" }), {
    code: "INVALID_APP_VERSION",
  });
  await assert.rejects(runs.record({ ...baseRun, status: "running" }), {
    code: "INVALID_RUN_STATUS",
  });
  await assert.rejects(runs.record({ ...baseRun, input: [] }), {
    code: "INVALID_RUN_INPUT",
  });
  await assert.rejects(runs.record({ ...baseRun, output: "nope" }), {
    code: "INVALID_RUN_OUTPUT",
  });
  await assert.rejects(runs.record({ ...baseRun, durationMs: -1 }), {
    code: "INVALID_DURATION",
  });

  assert.equal(pool.connected, false);
});

test("oversized run payloads are rejected", async () => {
  const pool = makePool();
  await assert.rejects(
    repository(pool).record({ ...baseRun, input: { blob: "x".repeat(70_000) } }),
    { code: "RUN_TOO_LARGE" },
  );
  assert.equal(pool.connected, false);
});

test("a writer records a run inside the tenant transaction", async () => {
  const pool = makePool({
    role: "owner",
    insertRows: [
      {
        id: RUN_ID,
        app_slug: baseRun.appSlug,
        app_version: baseRun.appVersion,
        status: baseRun.status,
        created_at: "2026-12-19T00:00:00Z",
      },
    ],
  });

  const run = await repository(pool).record(baseRun);
  assert.equal(run.id, RUN_ID);

  const setTenant = pool.client.calls.find((call) => call.sql.includes("set_config"));
  assert.deepEqual(setTenant.params, [TENANT]);

  const insert = pool.client.calls.find((call) =>
    call.sql.includes("INSERT INTO dahka.app_runs"),
  );
  assert.deepEqual(insert.params.slice(0, 5), [
    TENANT,
    "dahka-fin-log",
    "1",
    "user:123",
    "succeeded",
  ]);
  assert.equal(insert.params[5], JSON.stringify({ amount: 100 }));
  assert.equal(insert.params[6], JSON.stringify({ margin: 20 }));
  assert.ok(pool.client.calls.some((call) => /COMMIT/i.test(call.sql)));
});

test("a viewer cannot record a run", async () => {
  const pool = makePool({ role: "viewer" });
  await assert.rejects(repository(pool).record(baseRun), {
    code: "TENANT_MEMBERSHIP_REQUIRED",
  });
  assert.ok(pool.client.calls.some((call) => /ROLLBACK/i.test(call.sql)));
});

test("a non-member cannot record a run", async () => {
  const pool = makePool({ role: null });
  await assert.rejects(repository(pool).record(baseRun), {
    code: "TENANT_MEMBERSHIP_REQUIRED",
  });
});

test("list returns tenant runs and clamps the limit", async () => {
  const pool = makePool({
    role: "viewer",
    listRows: [{ id: RUN_ID, app_slug: "dahka-fin-log" }],
  });

  const rows = await repository(pool).list({
    tenantId: TENANT,
    actorSubject: "user:123",
    limit: 1000,
  });
  assert.deepEqual(rows, [{ id: RUN_ID, app_slug: "dahka-fin-log" }]);

  const select = pool.client.calls.find((call) =>
    call.sql.includes("FROM dahka.app_runs"),
  );
  assert.deepEqual(select.params, [TENANT, null, 100]);
});

test("a missing table is reported as a migration requirement", async () => {
  const pool = makePool({
    role: "owner",
    failOn: { match: "INSERT INTO dahka.app_runs", code: "42P01" },
  });
  await assert.rejects(repository(pool).record(baseRun), {
    code: "DATABASE_MIGRATION_REQUIRED",
  });
});

test("an unreachable database fails closed", async () => {
  const pool = makePool({ connectError: true });
  await assert.rejects(repository(pool).record(baseRun), {
    code: "DATABASE_UNAVAILABLE",
  });
});

test("optional fields normalize to null", () => {
  const run = validateAppRunInput({
    ...baseRun,
    output: undefined,
    errorCode: undefined,
    durationMs: undefined,
    requestId: undefined,
  });
  assert.equal(run.output, null);
  assert.equal(run.errorCode, null);
  assert.equal(run.durationMs, null);
  assert.equal(run.requestId, null);
});
