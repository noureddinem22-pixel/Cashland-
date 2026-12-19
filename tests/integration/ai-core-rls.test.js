import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import pg from "pg";

const { Client } = pg;

const ADMIN_CONFIG = (() => {
  if (process.env.DATABASE_URL) {
    return { connectionString: process.env.DATABASE_URL };
  }
  if (!process.env.PGHOST) {
    return null;
  }
  return {
    host: process.env.PGHOST,
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER || "postgres",
    password: process.env.PGPASSWORD || "",
    database: process.env.PGDATABASE || "dahka_test",
  };
})();
const APP_ROLE = "dahka_rls_app";
const APP_PASSWORD = "dahka_rls_pw";
const TENANT_A = "11111111-1111-1111-1111-111111111111";
const TENANT_B = "22222222-2222-2222-2222-222222222222";
const PROJECT_A = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const PROJECT_B = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const TASK_A = "a1111111-1111-1111-1111-111111111111";
const TASK_B = "b1111111-1111-1111-1111-111111111111";
const RUN_A = "a2222222-2222-4222-8222-222222222222";
const RUN_B = "b2222222-2222-4222-8222-222222222222";

function appConfig() {
  if (process.env.DATABASE_URL) {
    const url = new URL(process.env.DATABASE_URL);
    url.username = APP_ROLE;
    url.password = APP_PASSWORD;
    return { connectionString: url.toString() };
  }
  return {
    ...ADMIN_CONFIG,
    user: APP_ROLE,
    password: APP_PASSWORD,
  };
}

async function setTenant(client, tenantId) {
  await client.query("SELECT set_config('dahka.tenant_id', $1, false)", [tenantId]);
}

async function resetTenant(client) {
  await client.query("SELECT set_config('dahka.tenant_id', '', false)");
}

test(
  "AI Core migration applies and RLS isolates tenants on PostgreSQL",
  { skip: !ADMIN_CONFIG ? "DATABASE_URL or PG* variables are not set" : false },
  async (t) => {
    const admin = new Client(ADMIN_CONFIG);
    await admin.connect();
    t.after(async () => {
      await admin.end();
    });

    await admin.query("DROP SCHEMA IF EXISTS dahka CASCADE");
    await admin.query(`DROP ROLE IF EXISTS ${APP_ROLE}`);

    const migrations = await Promise.all([
      readFile(
        new URL("../../db/migrations/0001_ai_core_tenant_runtime.sql", import.meta.url),
        "utf8",
      ),
      readFile(new URL("../../db/migrations/0004_app_runs.sql", import.meta.url), "utf8"),
    ]);
    for (const migration of migrations) {
      await admin.query(migration);
    }

    await admin.query(
      `CREATE ROLE ${APP_ROLE} LOGIN PASSWORD '${APP_PASSWORD}' NOSUPERUSER NOBYPASSRLS`,
    );
    await admin.query(`GRANT USAGE ON SCHEMA dahka TO ${APP_ROLE}`);
    await admin.query(
      `GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA dahka TO ${APP_ROLE}`,
    );
    await admin.query(
      `GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA dahka TO ${APP_ROLE}`,
    );
    await admin.query(
      `GRANT EXECUTE ON FUNCTION dahka.current_tenant_id() TO ${APP_ROLE}`,
    );

    await admin.query(
      `INSERT INTO dahka.tenants (id, slug, name) VALUES
         ($1, 'tenant-a', 'Tenant A'),
         ($2, 'tenant-b', 'Tenant B')`,
      [TENANT_A, TENANT_B],
    );
    await admin.query(
      `INSERT INTO dahka.projects (id, tenant_id, slug, name) VALUES
         ($1, $2, 'project-a', 'Project A'),
         ($3, $4, 'project-b', 'Project B')`,
      [PROJECT_A, TENANT_A, PROJECT_B, TENANT_B],
    );
    await admin.query(
      `INSERT INTO dahka.tasks (id, tenant_id, project_id, task_type, payload) VALUES
         ($1, $2, $3, 'demo', $4::jsonb),
         ($5, $6, $7, 'demo', $8::jsonb)`,
      [
        TASK_A,
        TENANT_A,
        PROJECT_A,
        JSON.stringify({ tenant: "a" }),
        TASK_B,
        TENANT_B,
        PROJECT_B,
        JSON.stringify({ tenant: "b" }),
      ],
    );
    await admin.query(
      `INSERT INTO dahka.app_runs
         (id, tenant_id, app_slug, app_version, actor_subject, status, input)
       VALUES
         ($1, $2, 'dahka-fin-log', '1', 'user:a', 'succeeded', $3::jsonb),
         ($4, $5, 'proofflow', '1', 'user:b', 'failed', $6::jsonb)`,
      [
        RUN_A,
        TENANT_A,
        JSON.stringify({ tenant: "a" }),
        RUN_B,
        TENANT_B,
        JSON.stringify({ tenant: "b" }),
      ],
    );

    const app = new Client(appConfig());
    await app.connect();
    t.after(async () => {
      await app.end();
    });

    const identity = await app.query(
      "SELECT current_user, current_setting('is_superuser') AS superuser",
    );
    assert.equal(identity.rows[0].current_user, APP_ROLE);
    assert.equal(identity.rows[0].superuser, "off");

    await setTenant(app, TENANT_A);
    const tenantATasks = await app.query("SELECT id FROM dahka.tasks ORDER BY id");
    assert.deepEqual(
      tenantATasks.rows.map((row) => row.id),
      [TASK_A],
    );
    const tenantARuns = await app.query("SELECT id FROM dahka.app_runs ORDER BY id");
    assert.deepEqual(
      tenantARuns.rows.map((row) => row.id),
      [RUN_A],
    );
    const tenantATenants = await app.query("SELECT id FROM dahka.tenants ORDER BY id");
    assert.deepEqual(
      tenantATenants.rows.map((row) => row.id),
      [TENANT_A],
    );

    await setTenant(app, TENANT_B);
    const tenantBTasks = await app.query("SELECT id FROM dahka.tasks ORDER BY id");
    assert.deepEqual(
      tenantBTasks.rows.map((row) => row.id),
      [TASK_B],
    );
    const tenantBRuns = await app.query("SELECT id FROM dahka.app_runs ORDER BY id");
    assert.deepEqual(
      tenantBRuns.rows.map((row) => row.id),
      [RUN_B],
    );

    await resetTenant(app);
    const withoutTenant = await app.query(
      "SELECT count(*)::int AS count FROM dahka.tasks",
    );
    assert.equal(withoutTenant.rows[0].count, 0);
    const withoutTenantRuns = await app.query(
      "SELECT count(*)::int AS count FROM dahka.app_runs",
    );
    assert.equal(withoutTenantRuns.rows[0].count, 0);

    await setTenant(app, TENANT_A);
    await assert.rejects(
      app.query(
        `INSERT INTO dahka.tasks (tenant_id, project_id, task_type)
         VALUES ($1, $2, 'cross-tenant')`,
        [TENANT_B, PROJECT_B],
      ),
      /row-level security/,
    );
    await assert.rejects(
      app.query(
        `INSERT INTO dahka.app_runs (tenant_id, app_slug, actor_subject, status)
         VALUES ($1, 'proofflow', 'user:a', 'succeeded')`,
        [TENANT_B],
      ),
      /row-level security/,
    );
    await assert.rejects(
      app.query(
        `INSERT INTO dahka.app_runs (tenant_id, app_slug, actor_subject, status)
         VALUES ($1, 'proofflow', 'user:a', 'running')`,
        [TENANT_A],
      ),
      /app_runs_status_check/,
    );

    const crossUpdate = await app.query(
      "UPDATE dahka.tasks SET status = 'failed' WHERE id = $1 RETURNING id",
      [TASK_B],
    );
    assert.equal(crossUpdate.rowCount, 0);

    const crossDelete = await app.query(
      "DELETE FROM dahka.tasks WHERE id = $1 RETURNING id",
      [TASK_B],
    );
    assert.equal(crossDelete.rowCount, 0);

    await app.query(
      `INSERT INTO dahka.audit_events (tenant_id, event_type, resource_type)
       VALUES ($1, 'test', 'task')`,
      [TENANT_A],
    );
    await assert.rejects(
      app.query(
        "UPDATE dahka.audit_events SET event_type = 'tampered' WHERE tenant_id = $1",
        [TENANT_A],
      ),
      /append-only/,
    );
  },
);
