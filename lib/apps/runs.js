import { isUuid, validActorSubject } from "../ai-core/auth.js";
import { APP_SLUGS } from "./registry.js";

const STATUSES = new Set(["succeeded", "failed"]);
const WRITE_ROLES = new Set(["owner", "admin", "operator"]);
const MAX_JSON_BYTES = 64 * 1024;
const MAX_DURATION_MS = 10 * 60 * 1000;

export class AppRunError extends Error {
  constructor(code, status = 400) {
    super(code);
    this.name = "AppRunError";
    this.code = code;
    this.status = status;
  }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function jsonSize(value) {
  return Buffer.byteLength(JSON.stringify(value ?? {}), "utf8");
}

function validText(value, max) {
  return typeof value === "string" && value.length > 0 && value.length <= max;
}

export function validateAppRunInput(input) {
  const source = isPlainObject(input) ? input : {};
  if (!isUuid(source.tenantId)) throw new AppRunError("INVALID_TENANT_ID");
  if (!validActorSubject(source.actorSubject)) {
    throw new AppRunError("INVALID_ACTOR_SUBJECT");
  }
  if (!APP_SLUGS.includes(source.appSlug)) throw new AppRunError("INVALID_APP_SLUG");
  if (!validText(source.appVersion, 32)) {
    throw new AppRunError("INVALID_APP_VERSION");
  }
  if (!STATUSES.has(source.status)) throw new AppRunError("INVALID_RUN_STATUS");
  if (!isPlainObject(source.input)) throw new AppRunError("INVALID_RUN_INPUT");
  if (source.output != null && !isPlainObject(source.output)) {
    throw new AppRunError("INVALID_RUN_OUTPUT");
  }
  if (source.errorCode != null && !validText(source.errorCode, 64)) {
    throw new AppRunError("INVALID_ERROR_CODE");
  }
  if (source.requestId != null && !validText(source.requestId, 128)) {
    throw new AppRunError("INVALID_REQUEST_ID");
  }
  const durationMs = source.durationMs ?? null;
  if (
    durationMs !== null &&
    (!Number.isInteger(durationMs) || durationMs < 0 || durationMs > MAX_DURATION_MS)
  ) {
    throw new AppRunError("INVALID_DURATION");
  }
  if (
    jsonSize(source.input) > MAX_JSON_BYTES ||
    jsonSize(source.output) > MAX_JSON_BYTES
  ) {
    throw new AppRunError("RUN_TOO_LARGE", 413);
  }
  return {
    tenantId: source.tenantId,
    actorSubject: source.actorSubject,
    appSlug: source.appSlug,
    appVersion: source.appVersion,
    status: source.status,
    input: source.input,
    output: source.output ?? null,
    errorCode: source.errorCode ?? null,
    durationMs,
    requestId: source.requestId ?? null,
  };
}

export function createAppRunsRepository({ getPool }) {
  if (typeof getPool !== "function") throw new Error("GET_POOL_REQUIRED");

  async function withMembership({ tenantId, actorSubject, write }, work) {
    let client;
    try {
      client = await getPool().connect();
    } catch {
      throw new AppRunError("DATABASE_UNAVAILABLE", 503);
    }
    try {
      await client.query("BEGIN");
      await client.query("SELECT set_config('dahka.tenant_id', $1, true)", [tenantId]);
      const membership = await client.query(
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
      const role = membership.rows[0]?.role;
      if (!role || (write && !WRITE_ROLES.has(role))) {
        await client.query("ROLLBACK");
        throw new AppRunError("TENANT_MEMBERSHIP_REQUIRED", 403);
      }
      const result = await work(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      if (error instanceof AppRunError) throw error;
      if (error?.code === "42P01" || error?.code === "3F000") {
        throw new AppRunError("DATABASE_MIGRATION_REQUIRED", 503);
      }
      throw new AppRunError("DATABASE_OPERATION_FAILED", 502);
    } finally {
      client.release?.();
    }
  }

  return {
    async record(input) {
      const run = validateAppRunInput(input);
      return withMembership({ ...run, write: true }, async (client) => {
        const inserted = await client.query(
          `INSERT INTO dahka.app_runs
             (tenant_id, app_slug, app_version, actor_subject, status,
              input, output, error_code, duration_ms, request_id)
           VALUES ($1::uuid, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8, $9, $10)
           RETURNING id, app_slug, app_version, status, created_at`,
          [
            run.tenantId,
            run.appSlug,
            run.appVersion,
            run.actorSubject,
            run.status,
            JSON.stringify(run.input),
            run.output === null ? null : JSON.stringify(run.output),
            run.errorCode,
            run.durationMs,
            run.requestId,
          ],
        );
        return inserted.rows[0];
      });
    },

    async list({ tenantId, actorSubject, appSlug = null, limit = 20 } = {}) {
      if (!isUuid(tenantId)) throw new AppRunError("INVALID_TENANT_ID");
      if (!validActorSubject(actorSubject)) {
        throw new AppRunError("INVALID_ACTOR_SUBJECT");
      }
      if (appSlug !== null && !APP_SLUGS.includes(appSlug)) {
        throw new AppRunError("INVALID_APP_SLUG");
      }
      const bounded = Number.isInteger(limit) ? Math.min(Math.max(limit, 1), 100) : 20;
      return withMembership({ tenantId, actorSubject, write: false }, async (client) => {
        const result = await client.query(
          `SELECT id, app_slug, app_version, status, duration_ms, error_code, created_at
             FROM dahka.app_runs
            WHERE tenant_id = $1::uuid
              AND ($2::text IS NULL OR app_slug = $2)
            ORDER BY created_at DESC
            LIMIT $3`,
          [tenantId, appSlug, bounded],
        );
        return result.rows;
      });
    },
  };
}
