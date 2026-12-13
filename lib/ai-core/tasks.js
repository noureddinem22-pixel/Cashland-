import { HttpError, readJsonBody } from "../http.js";
import {
  isAuthorizedInternalRequest,
  isUuid,
  validActorSubject,
  validTenantId,
} from "./auth.js";
import { validIdempotencyKey, validPayload, validTaskType } from "./validation.js";

function jsonError(code, status) {
  return Response.json(
    { status: "error", code },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

async function verifyTenantMembership(client, tenantId, actorSubject, requiredWrite) {
  // The bearer token authenticates the trusted server-to-server caller.
  // Membership is independently checked in PostgreSQL for every request.
  const result = await client.query(
    `SELECT m.role
       FROM dahka.tenants t
       JOIN dahka.tenant_memberships m ON m.tenant_id = t.id
      WHERE t.id = $1::uuid
        AND t.status = 'active'
        AND m.user_subject = $2
        AND m.status = 'active'
      LIMIT 1`,
    [tenantId, actorSubject],
  );
  const role = result.rows[0]?.role;
  if (!role) return false;
  return !requiredWrite || ["owner", "admin", "operator"].includes(role);
}

async function readBody(request) {
  try {
    return { body: await readJsonBody(request, { maxBytes: 20 * 1024 }) };
  } catch (error) {
    if (error instanceof HttpError) {
      return {
        error: jsonError(
          error.code === "REQUEST_TOO_LARGE" ? "PAYLOAD_TOO_LARGE" : "INVALID_JSON",
          error.status || 400,
        ),
      };
    }
    return { error: jsonError("INVALID_JSON", 400) };
  }
}

export function createTasksHandlers({ getPool, env = process.env }) {
  async function POST(request) {
    if (!isAuthorizedInternalRequest(request, env)) {
      return jsonError("UNAUTHORIZED", 401);
    }
    if (env.AI_CORE_DATABASE_ENABLED !== "true") {
      return jsonError("DATABASE_RUNTIME_DISABLED", 403);
    }
    if (!env.DATABASE_URL) {
      return jsonError("DATABASE_NOT_CONFIGURED", 503);
    }

    const { body, error } = await readBody(request);
    if (error) return error;

    // actorSubject must come from the trusted server-side identity provider.
    // Never expose this service-token route directly to browser clients.
    const {
      tenantId,
      actorSubject,
      taskType,
      payload = {},
      idempotencyKey = null,
    } = body || {};
    if (!validTenantId(tenantId)) return jsonError("INVALID_TENANT_ID", 400);
    if (!validActorSubject(actorSubject)) {
      return jsonError("INVALID_ACTOR_SUBJECT", 400);
    }
    if (!validTaskType(taskType)) return jsonError("INVALID_TASK_TYPE", 400);
    if (!validPayload(payload)) return jsonError("INVALID_PAYLOAD", 400);
    if (!validIdempotencyKey(idempotencyKey)) {
      return jsonError("INVALID_IDEMPOTENCY_KEY", 400);
    }

    let client;
    try {
      client = await getPool().connect();
      await client.query("BEGIN");
      await client.query("SELECT set_config('dahka.tenant_id', $1, true)", [tenantId]);

      if (!(await verifyTenantMembership(client, tenantId, actorSubject, true))) {
        await client.query("ROLLBACK");
        return jsonError("TENANT_MEMBERSHIP_REQUIRED", 403);
      }

      const inserted = await client.query(
        `INSERT INTO dahka.tasks (tenant_id, task_type, payload, idempotency_key)
         VALUES ($1::uuid, $2, $3::jsonb, $4)
         ON CONFLICT (tenant_id, idempotency_key) DO NOTHING
         RETURNING id, tenant_id, task_type, status, payload, created_at`,
        [tenantId, taskType, JSON.stringify(payload), idempotencyKey],
      );

      let task = inserted.rows[0];
      let created = true;
      if (!task && idempotencyKey !== null) {
        created = false;
        const existing = await client.query(
          `SELECT id, tenant_id, task_type, status, payload, created_at
             FROM dahka.tasks
            WHERE tenant_id = $1::uuid
              AND idempotency_key = $2
              AND task_type = $3
              AND payload = $4::jsonb
            LIMIT 1`,
          [tenantId, idempotencyKey, taskType, JSON.stringify(payload)],
        );
        task = existing.rows[0];
        if (!task) {
          await client.query("ROLLBACK");
          return jsonError("IDEMPOTENCY_KEY_CONFLICT", 409);
        }
      }
      if (!task) throw new Error("TASK_INSERT_FAILED");

      await client.query("COMMIT");
      return Response.json(
        { status: "ok", task, created },
        {
          status: created ? 201 : 200,
          headers: { "Cache-Control": "no-store" },
        },
      );
    } catch (error) {
      if (client) await client.query("ROLLBACK").catch(() => {});
      const code =
        error?.code === "42P01" || error?.code === "3F000"
          ? "DATABASE_MIGRATION_REQUIRED"
          : "DATABASE_OPERATION_FAILED";
      return jsonError(code, code === "DATABASE_MIGRATION_REQUIRED" ? 503 : 500);
    } finally {
      client?.release();
    }
  }

  async function GET(request) {
    if (!isAuthorizedInternalRequest(request, env)) {
      return jsonError("UNAUTHORIZED", 401);
    }
    if (env.AI_CORE_DATABASE_ENABLED !== "true") {
      return jsonError("DATABASE_RUNTIME_DISABLED", 403);
    }
    if (!env.DATABASE_URL) {
      return jsonError("DATABASE_NOT_CONFIGURED", 503);
    }

    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get("tenantId");
    const actorSubject = searchParams.get("actorSubject");
    const taskId = searchParams.get("taskId");
    if (!validTenantId(tenantId) || !validActorSubject(actorSubject) || !isUuid(taskId)) {
      return jsonError("INVALID_QUERY", 400);
    }

    let client;
    try {
      client = await getPool().connect();
      await client.query("BEGIN");
      await client.query("SELECT set_config('dahka.tenant_id', $1, true)", [tenantId]);
      if (!(await verifyTenantMembership(client, tenantId, actorSubject, false))) {
        await client.query("ROLLBACK");
        return jsonError("TENANT_MEMBERSHIP_REQUIRED", 403);
      }
      const result = await client.query(
        "SELECT id, tenant_id, task_type, status, payload, result, created_at, updated_at FROM dahka.tasks WHERE id=$1::uuid AND tenant_id=$2::uuid",
        [taskId, tenantId],
      );
      await client.query("COMMIT");
      if (!result.rows[0]) return jsonError("TASK_NOT_FOUND", 404);
      return Response.json(
        { status: "ok", task: result.rows[0] },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch {
      if (client) await client.query("ROLLBACK").catch(() => {});
      return jsonError("DATABASE_OPERATION_FAILED", 500);
    } finally {
      client?.release();
    }
  }

  return { POST, GET };
}
