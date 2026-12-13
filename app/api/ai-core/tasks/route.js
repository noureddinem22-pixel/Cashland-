import { getPool, isAuthorizedInternalRequest, validTenantId } from "../../../../lib/ai-core/db.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonError(code, status) {
  return Response.json({ status: "error", code }, {
    status,
    headers: { "Cache-Control": "no-store" }
  });
}

function validActorSubject(value) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 255;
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
    [tenantId, actorSubject]
  );
  const role = result.rows[0]?.role;
  if (!role) return false;
  return !requiredWrite || ["owner", "admin", "operator"].includes(role);
}

export async function POST(request) {
  if (!isAuthorizedInternalRequest(request)) return jsonError("UNAUTHORIZED", 401);
  if (process.env.AI_CORE_DATABASE_ENABLED !== "true") return jsonError("DATABASE_RUNTIME_DISABLED", 403);

  let body;
  try { body = await request.json(); } catch { return jsonError("INVALID_JSON", 400); }

  // actorSubject must come from the trusted server-side identity provider.
  // Never expose this service-token route directly to browser clients.
  const { tenantId, actorSubject, taskType, payload = {}, idempotencyKey = null } = body || {};
  if (!validTenantId(tenantId)) return jsonError("INVALID_TENANT_ID", 400);
  if (!validActorSubject(actorSubject)) return jsonError("INVALID_ACTOR_SUBJECT", 400);
  if (typeof taskType !== "string" || !/^[a-z0-9._:-]{2,80}$/i.test(taskType)) return jsonError("INVALID_TASK_TYPE", 400);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return jsonError("INVALID_PAYLOAD", 400);
  if (Buffer.byteLength(JSON.stringify(payload), "utf8") > 16000) return jsonError("PAYLOAD_TOO_LARGE", 413);
  if (idempotencyKey !== null && (typeof idempotencyKey !== "string" || idempotencyKey.length < 1 || idempotencyKey.length > 128)) {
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
      [tenantId, taskType, JSON.stringify(payload), idempotencyKey]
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
        [tenantId, idempotencyKey, taskType, JSON.stringify(payload)]
      );
      task = existing.rows[0];
      if (!task) {
        await client.query("ROLLBACK");
        return jsonError("IDEMPOTENCY_KEY_CONFLICT", 409);
      }
    }
    if (!task) throw new Error("TASK_INSERT_FAILED");

    await client.query("COMMIT");
    return Response.json({ status: "ok", task, created }, {
      status: created ? 201 : 200,
      headers: { "Cache-Control": "no-store" }
    });
  } catch (error) {
    if (client) await client.query("ROLLBACK").catch(() => {});
    const code = error?.code === "42P01" || error?.code === "3F000"
      ? "DATABASE_MIGRATION_REQUIRED"
      : "DATABASE_OPERATION_FAILED";
    return jsonError(code, code === "DATABASE_MIGRATION_REQUIRED" ? 503 : 500);
  } finally {
    client?.release();
  }
}

export async function GET(request) {
  if (!isAuthorizedInternalRequest(request)) return jsonError("UNAUTHORIZED", 401);
  if (process.env.AI_CORE_DATABASE_ENABLED !== "true") return jsonError("DATABASE_RUNTIME_DISABLED", 403);
  const { searchParams } = new URL(request.url);
  const tenantId = searchParams.get("tenantId");
  const actorSubject = searchParams.get("actorSubject");
  const taskId = searchParams.get("taskId");
  if (!validTenantId(tenantId) || !validActorSubject(actorSubject) ||
      typeof taskId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(taskId)) {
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
      "SELECT id, tenant_id, task_type, status, payload, result, created_at, updated_at FROM dahka.tasks WHERE id=$1::uuid",
      [taskId]
    );
    await client.query("COMMIT");
    if (!result.rows[0]) return jsonError("TASK_NOT_FOUND", 404);
    return Response.json({ status: "ok", task: result.rows[0] }, {
      headers: { "Cache-Control": "no-store" }
    });
  } catch {
    if (client) await client.query("ROLLBACK").catch(() => {});
    return jsonError("DATABASE_OPERATION_FAILED", 500);
  } finally {
    client?.release();
  }
}
