import test from "node:test";
import assert from "node:assert/strict";
import { createTasksHandlers } from "../lib/ai-core/tasks.js";

const TOKEN = "test-secret-value";
const TENANT = "2c1f7e21-2a7b-4a2d-8d55-3a4b8c2f9e10";
const TASK_ID = "9f1c2d3e-4a5b-4c6d-8e7f-0a1b2c3d4e5f";
const baseEnv = {
  AI_CORE_INTERNAL_TOKEN: TOKEN,
  AI_CORE_DATABASE_ENABLED: "true",
  DATABASE_URL: "postgres://u:p@example.test/db",
};
const validBody = {
  tenantId: TENANT,
  actorSubject: "user:123",
  taskType: "commerce.sync",
  payload: { a: 1 },
};

function makePool(config = {}) {
  const calls = [];
  let released = false;
  const client = {
    calls,
    get released() {
      return released;
    },
    async query(sql, params) {
      calls.push({ sql, params });
      const {
        failOn,
        role = "owner",
        insertRows = [],
        existingRows = [],
        getRows = [],
      } = config;
      if (failOn && sql.includes(failOn.match)) {
        const error = new Error("db error");
        error.code = failOn.code;
        throw error;
      }
      if (/^\s*(BEGIN|COMMIT|ROLLBACK)/i.test(sql)) return { rows: [] };
      if (sql.includes("set_config")) return { rows: [] };
      if (sql.includes("FROM dahka.tenants")) {
        return { rows: role ? [{ role }] : [] };
      }
      if (sql.includes("INSERT INTO dahka.tasks")) return { rows: insertRows };
      if (sql.includes("idempotency_key = $2")) return { rows: existingRows };
      if (sql.includes("WHERE id=$1::uuid")) return { rows: getRows };
      return { rows: [] };
    },
    async release() {
      released = true;
    },
  };
  return { connect: async () => client, client };
}

function handlers(env, pool) {
  return createTasksHandlers({ env, getPool: () => pool });
}

function postReq(body, token = TOKEN) {
  return new Request("https://example.test/api/ai-core/tasks", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function getReq(query, token = TOKEN) {
  return new Request(`https://example.test/api/ai-core/tasks?${query}`, {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

const insertedRow = {
  id: TASK_ID,
  tenant_id: TENANT,
  task_type: "commerce.sync",
  status: "queued",
  payload: { a: 1 },
  created_at: "2026-12-13T00:00:00Z",
};

test("task routes require internal authentication", async () => {
  const { POST, GET } = handlers(baseEnv, makePool());
  const post = await POST(postReq(validBody, ""));
  assert.equal(post.status, 401);
  assert.equal((await post.json()).code, "UNAUTHORIZED");
  const get = await GET(
    getReq(`tenantId=${TENANT}&actorSubject=user:123&taskId=${TASK_ID}`, ""),
  );
  assert.equal(get.status, 401);
});

test("task routes stay disabled until the database gate is on", async () => {
  const { POST } = handlers(
    { ...baseEnv, AI_CORE_DATABASE_ENABLED: "false" },
    makePool(),
  );
  const response = await POST(postReq(validBody));
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "DATABASE_RUNTIME_DISABLED");
});

test("task routes fail closed without a database URL", async () => {
  const env = { ...baseEnv, DATABASE_URL: undefined };
  const response = await handlers(env, makePool()).POST(postReq(validBody));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "DATABASE_NOT_CONFIGURED");
});

test("task creation validates every field before touching the database", async () => {
  const { POST } = handlers(baseEnv, makePool());

  const badJson = await POST(postReq("{bad"));
  assert.equal(badJson.status, 400);
  assert.equal((await badJson.json()).code, "INVALID_JSON");

  const cases = [
    [{ ...validBody, tenantId: "nope" }, "INVALID_TENANT_ID"],
    [{ ...validBody, actorSubject: " " }, "INVALID_ACTOR_SUBJECT"],
    [{ ...validBody, taskType: "bad type" }, "INVALID_TASK_TYPE"],
    [{ ...validBody, payload: [1, 2] }, "INVALID_PAYLOAD"],
    [{ ...validBody, idempotencyKey: 42 }, "INVALID_IDEMPOTENCY_KEY"],
  ];
  for (const [body, code] of cases) {
    const response = await POST(postReq(body));
    assert.equal(response.status, 400, code);
    assert.equal((await response.json()).code, code);
  }
});

test("oversized payloads are rejected with a stable code", async () => {
  const { POST } = handlers(baseEnv, makePool());
  const bigPayload = { data: "x".repeat(17000) };
  const response = await POST(postReq({ ...validBody, payload: bigPayload }));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "INVALID_PAYLOAD");

  const hugeBody = JSON.stringify({ ...validBody, payload: { d: "x".repeat(25000) } });
  const tooLarge = await POST(postReq(hugeBody));
  assert.equal(tooLarge.status, 413);
  assert.equal((await tooLarge.json()).code, "PAYLOAD_TOO_LARGE");
});

test("creation is denied without an active writable membership", async () => {
  const noMember = makePool({ role: null });
  const denied = await handlers(baseEnv, noMember).POST(postReq(validBody));
  assert.equal(denied.status, 403);
  assert.equal((await denied.json()).code, "TENANT_MEMBERSHIP_REQUIRED");
  assert.ok(noMember.client.calls.some((c) => /^ROLLBACK/i.test(c.sql)));

  const viewer = makePool({ role: "viewer" });
  const forbidden = await handlers(baseEnv, viewer).POST(postReq(validBody));
  assert.equal(forbidden.status, 403);
});

test("a valid task is inserted inside a tenant-scoped transaction", async () => {
  const pool = makePool({ insertRows: [insertedRow] });
  const response = await handlers(baseEnv, pool).POST(postReq(validBody));
  assert.equal(response.status, 201);
  const body = await response.json();
  assert.equal(body.status, "ok");
  assert.equal(body.created, true);
  assert.equal(body.task.id, TASK_ID);
  const setConfig = pool.client.calls.find((c) => c.sql.includes("set_config"));
  assert.deepEqual(setConfig.params, [TENANT]);
  assert.equal(pool.client.released, true);
});

test("replaying an idempotency key returns the existing task", async () => {
  const pool = makePool({ insertRows: [], existingRows: [insertedRow] });
  const response = await handlers(baseEnv, pool).POST(
    postReq({ ...validBody, idempotencyKey: "k-1" }),
  );
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.created, false);
  assert.equal(body.task.id, TASK_ID);
});

test("conflicting idempotency reuse returns 409", async () => {
  const pool = makePool({ insertRows: [], existingRows: [] });
  const response = await handlers(baseEnv, pool).POST(
    postReq({ ...validBody, idempotencyKey: "k-1" }),
  );
  assert.equal(response.status, 409);
  assert.equal((await response.json()).code, "IDEMPOTENCY_KEY_CONFLICT");
});

test("database failures map to stable codes and always roll back", async () => {
  const migration = makePool({ failOn: { match: "INSERT INTO", code: "42P01" } });
  const migrationResponse = await handlers(baseEnv, migration).POST(postReq(validBody));
  assert.equal(migrationResponse.status, 503);
  assert.equal((await migrationResponse.json()).code, "DATABASE_MIGRATION_REQUIRED");
  assert.ok(migration.client.calls.some((c) => /^ROLLBACK/i.test(c.sql)));

  const generic = makePool({ failOn: { match: "INSERT INTO", code: "23505" } });
  const genericResponse = await handlers(baseEnv, generic).POST(postReq(validBody));
  assert.equal(genericResponse.status, 500);
  assert.equal((await genericResponse.json()).code, "DATABASE_OPERATION_FAILED");

  const brokenPool = {
    connect: async () => {
      throw new Error("no connection");
    },
  };
  const brokenResponse = await handlers(baseEnv, brokenPool).POST(postReq(validBody));
  assert.equal(brokenResponse.status, 500);
});

test("task reads validate the query, enforce membership and return 404", async () => {
  const { GET } = handlers(baseEnv, makePool());
  const invalid = await GET(getReq(`tenantId=${TENANT}`));
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).code, "INVALID_QUERY");

  const noMember = await handlers(baseEnv, makePool({ role: null })).GET(
    getReq(`tenantId=${TENANT}&actorSubject=user:123&taskId=${TASK_ID}`),
  );
  assert.equal(noMember.status, 403);

  const notFound = await handlers(baseEnv, makePool({ getRows: [] })).GET(
    getReq(`tenantId=${TENANT}&actorSubject=user:123&taskId=${TASK_ID}`),
  );
  assert.equal(notFound.status, 404);
  assert.equal((await notFound.json()).code, "TASK_NOT_FOUND");
});

test("a member can read a task", async () => {
  const row = { ...insertedRow, result: null, updated_at: insertedRow.created_at };
  const pool = makePool({ role: "viewer", getRows: [row] });
  const response = await handlers(baseEnv, pool).GET(
    getReq(`tenantId=${TENANT}&actorSubject=user:123&taskId=${TASK_ID}`),
  );
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.status, "ok");
  assert.equal(body.task.id, TASK_ID);
});

test("task reads are tenant-scoped in SQL, not only by RLS", async () => {
  const pool = makePool({ role: "viewer", getRows: [] });
  const response = await handlers(baseEnv, pool).GET(
    getReq(`tenantId=${TENANT}&actorSubject=user:123&taskId=${TASK_ID}`),
  );
  assert.equal(response.status, 404);
  const read = pool.client.calls.find(
    (call) => call.sql.includes("FROM dahka.tasks") && call.sql.includes("WHERE id="),
  );
  assert.ok(read, "task read query was issued");
  assert.match(read.sql, /tenant_id\s*=\s*\$2::uuid/);
  assert.deepEqual(read.params, [TASK_ID, TENANT]);
});
