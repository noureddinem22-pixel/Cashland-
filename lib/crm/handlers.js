import { randomUUID } from "node:crypto";
import { readJsonBody, HttpError } from "../http.js";
import { isAuthorizedInternalRequest, validActorSubject, validTenantId } from "../ai-core/auth.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STAGES = new Set(["research","new","qualified","meeting","proposal","won","lost"]);

function response(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

async function bodyOf(request) {
  try {
    return await readJsonBody(request, { maxBytes: 12 * 1024 });
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new Error("INVALID_JSON");
  }
}

async function verifyMembership(client, tenantId, actorSubject, write) {
  const result = await client.query(
    `SELECT m.role
       FROM dahka.tenants t
       JOIN dahka.tenant_memberships m ON m.tenant_id=t.id
      WHERE t.id=$1::uuid AND t.status='active'
        AND m.user_subject=$2 AND m.status='active'
      LIMIT 1`,
    [tenantId, actorSubject],
  );
  const role = result.rows[0]?.role;
  return Boolean(role && (!write || ["owner","admin","operator"].includes(role)));
}

export function createCrmHandlers({ getPool, env = process.env }) {
  async function GET(request) {
    if (!isAuthorizedInternalRequest(request, env)) return response({ error: "UNAUTHORIZED" }, 401);
    if (env.CRM_ENABLED !== "true") return response({ error: "CRM_RUNTIME_DISABLED" }, 403);
    if (!env.DATABASE_URL) return response({ error: "DATABASE_NOT_CONFIGURED" }, 503);

    const url = new URL(request.url);
    const tenantId = url.searchParams.get("tenantId");
    const actorSubject = url.searchParams.get("actorSubject");
    if (!validTenantId(tenantId) || !validActorSubject(actorSubject)) {
      return response({ error: "INVALID_QUERY" }, 400);
    }

    let client;
    try {
      client = await getPool().connect();
      await client.query("BEGIN");
      await client.query("SELECT set_config('dahka.tenant_id',$1,true)", [tenantId]);
      if (!(await verifyMembership(client, tenantId, actorSubject, false))) {
        await client.query("ROLLBACK");
        return response({ error: "TENANT_MEMBERSHIP_REQUIRED" }, 403);
      }
      const leads = await client.query(
        `SELECT stage, count(*)::int AS count
           FROM dahka_crm.leads WHERE tenant_id=$1::uuid
          GROUP BY stage ORDER BY stage`,
        [tenantId],
      );
      const opportunities = await client.query(
        `SELECT stage, count(*)::int AS count,
                coalesce(sum(amount_minor),0)::text AS amount_minor
           FROM dahka_crm.opportunities WHERE tenant_id=$1::uuid
          GROUP BY stage ORDER BY stage`,
        [tenantId],
      );
      const tasks = await client.query(
        `SELECT count(*)::int AS overdue
           FROM dahka_crm.leads
          WHERE tenant_id=$1::uuid AND next_action_at < now()
            AND stage NOT IN ('won','lost')`,
        [tenantId],
      );
      await client.query("COMMIT");
      return response({
        status: "ok",
        generatedAt: new Date().toISOString(),
        metrics: {
          leadsByStage: leads.rows,
          opportunitiesByStage: opportunities.rows,
          overdueActions: tasks.rows[0]?.overdue ?? 0,
          collectedRevenue: null,
          collectedRevenueNote: "Not calculated until a tenant-linked, reconciled payment source is configured.",
        },
      });
    } catch (error) {
      if (client) await client.query("ROLLBACK").catch(() => {});
      const missing = error?.code === "42P01" || error?.code === "3F000";
      return response({ error: missing ? "CRM_MIGRATION_REQUIRED" : "CRM_READ_FAILED" }, missing ? 503 : 500);
    } finally {
      client?.release();
    }
  }

  async function POST(request) {
    if (!isAuthorizedInternalRequest(request, env)) return response({ error: "UNAUTHORIZED" }, 401);
    if (env.CRM_ENABLED !== "true") return response({ error: "CRM_RUNTIME_DISABLED" }, 403);
    if (!env.DATABASE_URL) return response({ error: "DATABASE_NOT_CONFIGURED" }, 503);

    let input;
    try {
      input = await bodyOf(request);
    } catch (error) {
      return response({ error: error?.status === 413 ? "PAYLOAD_TOO_LARGE" : "INVALID_JSON" }, error?.status || 400);
    }

    const tenantId = input?.tenantId;
    const actorSubject = input?.actorSubject;
    const companyName = clean(input?.companyName, 160);
    const title = clean(input?.title, 180);
    const sector = clean(input?.sector, 100);
    const website = clean(input?.website, 300);
    const publicPhone = clean(input?.publicPhone, 40);
    const publicEmail = clean(input?.publicEmail, 160).toLowerCase();
    const address = clean(input?.address, 300);
    const sourceUrl = clean(input?.sourceUrl, 500);
    const stage = clean(input?.stage, 20) || "research";
    const source = clean(input?.source, 40) || "manual";
    const requestId = randomUUID();

    if (!validTenantId(tenantId) || !validActorSubject(actorSubject)) return response({ error: "INVALID_IDENTITY" }, 400);
    if (companyName.length < 2 || title.length < 2 || !STAGES.has(stage)) return response({ error: "INVALID_LEAD" }, 400);
    if (publicEmail && !EMAIL.test(publicEmail)) return response({ error: "INVALID_EMAIL" }, 400);
    for (const [value, field] of [[website,"website"],[sourceUrl,"sourceUrl"]]) {
      if (!value) continue;
      try {
        const parsed = new URL(value);
        if (parsed.protocol !== "https:") return response({ error: "INVALID_URL", field }, 400);
      } catch {
        return response({ error: "INVALID_URL", field }, 400);
      }
    }

    let client;
    try {
      client = await getPool().connect();
      await client.query("BEGIN");
      await client.query("SELECT set_config('dahka.tenant_id',$1,true)", [tenantId]);
      if (!(await verifyMembership(client, tenantId, actorSubject, true))) {
        await client.query("ROLLBACK");
        return response({ error: "TENANT_MEMBERSHIP_REQUIRED" }, 403);
      }
      const companyResult = await client.query(
        `INSERT INTO dahka_crm.companies
          (tenant_id,name,website,sector,public_phone,public_email,address,source_url)
         VALUES ($1::uuid,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (tenant_id, (lower(name))) DO UPDATE SET
          website=coalesce(excluded.website,dahka_crm.companies.website),
          sector=coalesce(excluded.sector,dahka_crm.companies.sector),
          public_phone=coalesce(excluded.public_phone,dahka_crm.companies.public_phone),
          public_email=coalesce(excluded.public_email,dahka_crm.companies.public_email),
          address=coalesce(excluded.address,dahka_crm.companies.address),
          source_url=coalesce(excluded.source_url,dahka_crm.companies.source_url),
          updated_at=now()
         RETURNING id,name`,
        [tenantId,companyName,website||null,sector||null,publicPhone||null,publicEmail||null,address||null,sourceUrl||null],
      );
      const company = companyResult.rows[0];
      const leadResult = await client.query(
        `INSERT INTO dahka_crm.leads
          (tenant_id,company_id,title,stage,source,source_url,consent_status,contact_allowed,created_by)
         VALUES ($1::uuid,$2::uuid,$3,$4,$5,$6,'unknown',false,$7)
         RETURNING id,company_id,title,stage,source,consent_status,contact_allowed,created_at`,
        [tenantId,company.id,title,stage,source,sourceUrl||null,actorSubject],
      );
      const lead = leadResult.rows[0];
      await client.query(
        `INSERT INTO dahka_crm.audit_events
          (tenant_id,actor_subject,event_type,resource_type,resource_id,request_id,details)
         VALUES ($1::uuid,$2,'crm.lead.created','lead',$3,$4,$5::jsonb)`,
        [tenantId,actorSubject,lead.id,requestId,JSON.stringify({ stage, source })],
      );
      await client.query("COMMIT");
      return response({ status: "ok", company, lead, requestId }, 201);
    } catch (error) {
      if (client) await client.query("ROLLBACK").catch(() => {});
      const missing = error?.code === "42P01" || error?.code === "3F000";
      return response({ error: missing ? "CRM_MIGRATION_REQUIRED" : "CRM_WRITE_FAILED", requestId }, missing ? 503 : 500);
    } finally {
      client?.release();
    }
  }

  return { GET, POST };
}
