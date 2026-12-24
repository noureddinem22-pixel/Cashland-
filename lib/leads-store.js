import { randomBytes } from "node:crypto";
import pg from "pg";
import { SERVICE_OFFER_IDS } from "./services/offers.js";

const { Pool } = pg;

export const LEAD_STATUSES = Object.freeze([
  "new",
  "contacted",
  "qualified",
  "won",
  "archived",
]);

export const LEAD_REFERENCE_PATTERN = /^DHK-\d{8}-[A-F0-9]{6}$/;

const CSV_FORMULA_PREFIX = /^[=+\-@\t\r]/;
const CSV_COLUMNS = Object.freeze([
  "reference",
  "created_at",
  "status",
  "source",
  "plan",
  "offer",
  "interval",
  "currency",
  "country",
  "locale",
  "timeline",
  "mode",
  "name",
  "company",
  "email",
  "phone",
  "team_size",
  "forwarded",
  "message",
]);

const CREATE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS service_leads (
  id BIGSERIAL PRIMARY KEY,
  reference VARCHAR(32) NOT NULL UNIQUE,
  source VARCHAR(32) NOT NULL,
  plan VARCHAR(20) NOT NULL,
  offer VARCHAR(24) NOT NULL DEFAULT '',
  interval VARCHAR(20) NOT NULL DEFAULT '',
  currency VARCHAR(8) NOT NULL DEFAULT 'eur',
  country VARCHAR(8) NOT NULL DEFAULT '',
  locale VARCHAR(8) NOT NULL DEFAULT 'fr',
  timeline VARCHAR(20) NOT NULL DEFAULT '',
  mode VARCHAR(24) NOT NULL DEFAULT '',
  name VARCHAR(80) NOT NULL,
  company VARCHAR(120) NOT NULL DEFAULT '',
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(32) NOT NULL DEFAULT '',
  team_size VARCHAR(20) NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  status VARCHAR(24) NOT NULL DEFAULT 'new',
  forwarded BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

const CREATE_INDEX_CREATED_SQL = `
CREATE INDEX IF NOT EXISTS idx_service_leads_created_at
  ON service_leads (created_at DESC);
`;

const CREATE_INDEX_STATUS_SQL = `
CREATE INDEX IF NOT EXISTS idx_service_leads_status
  ON service_leads (status);
`;

let poolInstance = null;
let poolConnectionString = "";
let testPoolOverride = null;
let ensuredPoolRef = null;

export function getLeadsDatabaseConfig(env = process.env) {
  const raw = (env.POSTGRES_URL || env.DATABASE_URL || "").trim();
  const valid = raw.startsWith("postgres://") || raw.startsWith("postgresql://");
  return {
    connectionString: valid ? raw : "",
    configured: valid,
    sslDisable: env.DATABASE_SSL === "disable",
    sslNoVerify: env.DATABASE_SSL === "no-verify",
    sslCa: (env.POSTGRES_CA_CERT || env.DATABASE_SSL_CA || "")
      .replace(/\\n/g, "\n")
      .trim(),
  };
}

function isSupabaseHost(hostname) {
  const host = (hostname || "").toLowerCase();
  return host.endsWith(".supabase.com") || host.endsWith(".supabase.co");
}

export function resolveLeadsPoolConfig(env = process.env) {
  const cfg = getLeadsDatabaseConfig(env);
  if (!cfg.configured) {
    throw new Error("LEADS_DATABASE_NOT_CONFIGURED");
  }
  if (cfg.sslDisable) {
    return {
      connectionString: cfg.connectionString,
      ssl: false,
    };
  }
  if (cfg.sslCa) {
    return {
      connectionString: cfg.connectionString,
      ssl: { rejectUnauthorized: true, ca: cfg.sslCa },
    };
  }

  let connectionString = cfg.connectionString;
  let useLibpqNoVerify = cfg.sslNoVerify;

  try {
    const parsed = new URL(cfg.connectionString);
    const sslmode = (parsed.searchParams.get("sslmode") || "").toLowerCase();
    const explicitStrict = sslmode === "verify-full" || sslmode === "verify-ca";
    if (!explicitStrict && isSupabaseHost(parsed.hostname)) {
      useLibpqNoVerify = true;
    }
    if (useLibpqNoVerify) {
      if (!parsed.searchParams.has("sslmode")) {
        parsed.searchParams.set("sslmode", "require");
      }
      parsed.searchParams.set("uselibpqcompat", "true");
      connectionString = parsed.toString();
    }
  } catch {
    // Keep original connectionString if URL parsing fails.
  }

  return {
    connectionString,
    ssl: useLibpqNoVerify ? { rejectUnauthorized: false } : { rejectUnauthorized: true },
  };
}

export function setLeadsPoolForTesting(customPool) {
  testPoolOverride = customPool;
  ensuredPoolRef = null;
}

export function resetLeadsPoolForTesting() {
  testPoolOverride = null;
  ensuredPoolRef = null;
}

export function getLeadsPool(env = process.env) {
  if (testPoolOverride) return testPoolOverride;
  const poolCfg = resolveLeadsPoolConfig(env);
  if (!poolInstance || poolConnectionString !== poolCfg.connectionString) {
    poolConnectionString = poolCfg.connectionString;
    ensuredPoolRef = null;
    poolInstance = new Pool({
      connectionString: poolCfg.connectionString,
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 5000,
      ssl: poolCfg.ssl,
    });
    poolInstance.on("error", () => {});
  }
  return poolInstance;
}

export function generateLeadReference(now = new Date()) {
  const date = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const yyyy = String(date.getUTCFullYear());
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `DHK-${yyyy}${mm}${dd}-${suffix}`;
}

export async function ensureServiceLeadsSchema(db) {
  if (ensuredPoolRef === db) return;
  await db.query(CREATE_TABLE_SQL);
  await db.query(CREATE_INDEX_CREATED_SQL);
  await db.query(CREATE_INDEX_STATUS_SQL);
  ensuredPoolRef = db;
}

export async function insertServiceLead(
  lead,
  {
    source = "dahka-services",
    forwarded = false,
    db = null,
    env = process.env,
    now = new Date(),
  } = {},
) {
  const executor = db || getLeadsPool(env);
  await ensureServiceLeadsSchema(executor);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const reference = generateLeadReference(now);
    try {
      const result = await executor.query(
        `INSERT INTO service_leads (
          reference, source, plan, offer, interval, currency, country,
          locale, timeline, mode, name, company, email, phone, team_size,
          message, status, forwarded
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12, $13, $14, $15,
          $16, 'new', $17
        )
        RETURNING id, reference, status, forwarded, created_at`,
        [
          reference,
          source,
          lead.plan || "service",
          lead.offer || "",
          lead.interval || "",
          lead.currency || "eur",
          lead.country || "",
          lead.locale || "fr",
          lead.timeline || "",
          lead.mode || "",
          lead.name || "",
          lead.company || "",
          lead.email || "",
          lead.phone || "",
          lead.teamSize || "",
          lead.message || "",
          Boolean(forwarded),
        ],
      );
      const row = result?.rows?.[0] || {};
      return {
        id: row.id ?? null,
        reference: row.reference || reference,
        status: row.status || "new",
        forwarded: Boolean(row.forwarded ?? forwarded),
        createdAt: row.created_at
          ? new Date(row.created_at).toISOString()
          : now.toISOString(),
      };
    } catch (error) {
      if (error?.code === "23505" && attempt < 2) {
        continue;
      }
      throw error;
    }
  }
  throw new Error("LEAD_REFERENCE_COLLISION");
}

export async function markServiceLeadForwarded(
  reference,
  forwarded,
  { db = null, env = process.env } = {},
) {
  const executor = db || getLeadsPool(env);
  await ensureServiceLeadsSchema(executor);
  await executor.query("UPDATE service_leads SET forwarded = $2 WHERE reference = $1", [
    reference,
    Boolean(forwarded),
  ]);
}

export function normalizeLeadListFilters({ limit, status, offer } = {}) {
  let parsedLimit = 50;
  if (limit !== undefined && limit !== null && limit !== "") {
    const num = Number(limit);
    if (!Number.isInteger(num) || num < 1 || num > 200) {
      return { ok: false, error: "limit" };
    }
    parsedLimit = num;
  }

  let parsedStatus = "";
  if (status !== undefined && status !== null && status !== "") {
    const value = String(status).trim().toLowerCase();
    if (!LEAD_STATUSES.includes(value)) {
      return { ok: false, error: "status" };
    }
    parsedStatus = value;
  }

  let parsedOffer = "";
  if (offer !== undefined && offer !== null && offer !== "") {
    const value = String(offer).trim().toLowerCase();
    if (!SERVICE_OFFER_IDS.includes(value)) {
      return { ok: false, error: "offer" };
    }
    parsedOffer = value;
  }

  return {
    ok: true,
    filters: { limit: parsedLimit, status: parsedStatus, offer: parsedOffer },
  };
}

export async function listServiceLeads(
  { limit = 50, status = "", offer = "" } = {},
  { db = null, env = process.env } = {},
) {
  const executor = db || getLeadsPool(env);
  await ensureServiceLeadsSchema(executor);

  const conditions = [];
  const params = [];

  if (status) {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }
  if (offer) {
    params.push(offer);
    conditions.push(`offer = $${params.length}`);
  }

  const safeLimit = Math.max(1, Math.min(200, Number(limit) || 50));
  params.push(safeLimit);

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const sql = `
    SELECT
      id, reference, source, plan, offer, interval, currency, country,
      locale, timeline, mode, name, company, email, phone, team_size,
      message, status, forwarded, created_at
    FROM service_leads
    ${where}
    ORDER BY created_at DESC, id DESC
    LIMIT $${params.length}
  `;
  const result = await executor.query(sql, params);
  return (result?.rows || []).map((row) => ({
    id: row.id ?? null,
    reference: row.reference || "",
    source: row.source || "",
    plan: row.plan || "",
    offer: row.offer || "",
    interval: row.interval || "",
    currency: row.currency || "",
    country: row.country || "",
    locale: row.locale || "",
    timeline: row.timeline || "",
    mode: row.mode || "",
    name: row.name || "",
    company: row.company || "",
    email: row.email || "",
    phone: row.phone || "",
    team_size: row.team_size || "",
    message: row.message || "",
    status: row.status || "new",
    forwarded: Boolean(row.forwarded),
    created_at:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at || ""),
  }));
}

export function escapeCsvCell(value) {
  if (value === null || value === undefined) return "";
  let str = String(value);
  const trimmedStart = str.replace(/^[ ]+/, "");
  if (CSV_FORMULA_PREFIX.test(str) || CSV_FORMULA_PREFIX.test(trimmedStart)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function formatLeadsCsv(rows) {
  const header = CSV_COLUMNS.join(",");
  const lines = (Array.isArray(rows) ? rows : []).map((row) =>
    CSV_COLUMNS.map((col) => escapeCsvCell(row?.[col])).join(","),
  );
  return [header, ...lines].join("\r\n") + "\r\n";
}
