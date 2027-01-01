import { randomBytes } from "node:crypto";
import pg from "pg";
import { SERVICE_OFFER_IDS } from "./services/offers.js";
import { resolveDatabaseUrl } from "./db/connection.js";

const { Pool } = pg;

export const LEADS_CONNECTION_TIMEOUT_MS = 12000;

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

const SUPABASE_SELECT_COLUMNS =
  "id,reference,source,plan,offer,interval,currency,country,locale,timeline,mode,name,company,email,phone,team_size,message,status,forwarded,created_at,updated_at";

const RETRYABLE_PG_ERROR_CODES = new Set([
  "ETIMEDOUT",
  "ECONNREFUSED",
  "ECONNRESET",
  "ENOTFOUND",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "EPIPE",
  "EAI_AGAIN",
  "08000",
  "08001",
  "08003",
  "08004",
  "08006",
  "57P01",
  "57P02",
  "57P03",
  "SELF_SIGNED_CERT_IN_CHAIN",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
  "DEPTH_ZERO_SELF_SIGNED_CERT",
  "ERR_TLS_CERT_ALTNAME_INVALID",
]);

const RETRYABLE_PG_MESSAGE_PATTERN =
  /timeout|timed out|connection terminated|connect econn|getaddrinfo|socket hang up|cannot connect|ssl|certificate/i;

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
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ
);
`;

const ADD_UPDATED_AT_SQL = `
ALTER TABLE service_leads
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;
`;

const CREATE_INDEX_CREATED_SQL = `
CREATE INDEX IF NOT EXISTS idx_service_leads_created_at
  ON service_leads (created_at DESC);
`;

const CREATE_INDEX_STATUS_SQL = `
CREATE INDEX IF NOT EXISTS idx_service_leads_status
  ON service_leads (status);
`;

const poolCache = new Map();
let ensuredPools = new WeakSet();
let testPoolOverride = null;
let testPoolFactoryOverride = null;
let testFetchOverride = null;

function isValidPostgresUrl(raw) {
  return (
    typeof raw === "string" &&
    (raw.startsWith("postgres://") || raw.startsWith("postgresql://"))
  );
}

function normalizeSupabaseUrl(raw) {
  const value = String(raw || "").trim();
  if (!value) return "";
  try {
    const parsed = new URL(value);
    const isLocal = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && isLocal)) {
      return "";
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, "");
  } catch {
    return "";
  }
}

function createSafeStorageError(message, code) {
  const err = new Error(message);
  if (code) err.code = code;
  return err;
}

export function isRetryablePgConnectionError(error) {
  if (!error) return false;
  if (error.name === "AbortError" || error.name === "TimeoutError") {
    return true;
  }
  const code = typeof error.code === "string" ? error.code.toUpperCase() : "";
  if (code && RETRYABLE_PG_ERROR_CODES.has(code)) {
    return true;
  }
  const message = typeof error.message === "string" ? error.message : "";
  return RETRYABLE_PG_MESSAGE_PATTERN.test(message);
}

export function getLeadsDatabaseConfig(env = process.env) {
  // One rule for every layer: an explicit DATABASE_URL wins over the
  // integration's POSTGRES_URL. Reading them in the other order sent leads to a
  // different database than invoices and identities when both were set.
  const primaryRaw = (
    resolveDatabaseUrl(env).url ||
    env.POSTGRES_URL ||
    env.DATABASE_URL ||
    ""
  ).trim();
  const nonPoolingRaw = (env.POSTGRES_URL_NON_POOLING || "").trim();
  const primaryValid = isValidPostgresUrl(primaryRaw);
  const nonPoolingValid = isValidPostgresUrl(nonPoolingRaw);

  const postgresUrls = [];
  if (primaryValid) postgresUrls.push(primaryRaw);
  if (nonPoolingValid && !postgresUrls.includes(nonPoolingRaw)) {
    postgresUrls.push(nonPoolingRaw);
  }

  const connectionString = postgresUrls[0] || "";
  const fallbackConnectionString = postgresUrls[1] || "";

  const supabaseUrl = normalizeSupabaseUrl(env.SUPABASE_URL);
  const supabaseServiceRoleKey = (env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const supabaseRestConfigured = Boolean(supabaseUrl && supabaseServiceRoleKey);
  const postgresConfigured = postgresUrls.length > 0;

  return {
    connectionString,
    fallbackConnectionString,
    postgresUrls,
    postgresConfigured,
    supabaseUrl,
    supabaseServiceRoleKey,
    supabaseRestConfigured,
    configured: postgresConfigured || supabaseRestConfigured,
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

// The single TLS policy for every PostgreSQL layer of the app. Supabase's pooler
// presents a chain Node's bundled CA store does not always accept, so a
// `.supabase.co` host falls back to libpq's `require` semantics unless the URL
// asks for `verify-full`/`verify-ca`. Keeping this in one place stops the
// identity and API layers from failing on TLS while the leads store connects.
export function resolvePostgresSsl(env, target) {
  if (env.DATABASE_SSL === "disable") return { connectionString: target, ssl: false };
  const ca = (env.POSTGRES_CA_CERT || env.DATABASE_SSL_CA || "")
    .replace(/\\n/g, "\n")
    .trim();
  if (ca) return { connectionString: target, ssl: { rejectUnauthorized: true, ca } };

  let connectionString = target;
  let useLibpqNoVerify = env.DATABASE_SSL === "no-verify";

  try {
    const parsed = new URL(target);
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

export function resolveLeadsPoolConfig(env = process.env, rawConnectionString = null) {
  const cfg = getLeadsDatabaseConfig(env);
  const target =
    typeof rawConnectionString === "string" && rawConnectionString.trim()
      ? rawConnectionString.trim()
      : cfg.connectionString;
  if (!isValidPostgresUrl(target)) {
    throw createSafeStorageError(
      "LEADS_DATABASE_NOT_CONFIGURED",
      "LEADS_DATABASE_NOT_CONFIGURED",
    );
  }
  const { connectionString, ssl } = resolvePostgresSsl(env, target);
  return { connectionString, connectionTimeoutMillis: LEADS_CONNECTION_TIMEOUT_MS, ssl };
}

export function setLeadsPoolForTesting(customPool) {
  testPoolOverride = customPool;
  ensuredPools = new WeakSet();
}

export function setLeadsPoolFactoryForTesting(factory) {
  testPoolFactoryOverride = typeof factory === "function" ? factory : null;
  poolCache.clear();
  ensuredPools = new WeakSet();
}

export function setLeadsFetchForTesting(fetchImpl) {
  testFetchOverride = typeof fetchImpl === "function" ? fetchImpl : null;
}

export function resetLeadsPoolForTesting() {
  testPoolOverride = null;
  testPoolFactoryOverride = null;
  testFetchOverride = null;
  poolCache.clear();
  ensuredPools = new WeakSet();
}

export function getLeadsPool(env = process.env, rawConnectionString = null) {
  if (testPoolOverride) return testPoolOverride;
  const poolCfg = resolveLeadsPoolConfig(env, rawConnectionString);
  const existing = poolCache.get(poolCfg.connectionString);
  if (existing) return existing;

  const options = {
    connectionString: poolCfg.connectionString,
    max: 3,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: poolCfg.connectionTimeoutMillis,
    ssl: poolCfg.ssl,
  };
  const created = testPoolFactoryOverride
    ? testPoolFactoryOverride(options)
    : new Pool(options);
  if (typeof created?.on === "function") {
    created.on("error", () => {});
  }
  poolCache.set(poolCfg.connectionString, created);
  return created;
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
  if (ensuredPools.has(db)) return;
  await db.query(CREATE_TABLE_SQL);
  await db.query(ADD_UPDATED_AT_SQL);
  await db.query(CREATE_INDEX_CREATED_SQL);
  await db.query(CREATE_INDEX_STATUS_SQL);
  ensuredPools.add(db);
}

function normalizeLeadRow(row) {
  return {
    id: row?.id ?? null,
    reference: row?.reference || "",
    source: row?.source || "",
    plan: row?.plan || "",
    offer: row?.offer || "",
    interval: row?.interval || "",
    currency: row?.currency || "",
    country: row?.country || "",
    locale: row?.locale || "",
    timeline: row?.timeline || "",
    mode: row?.mode || "",
    name: row?.name || "",
    company: row?.company || "",
    email: row?.email || "",
    phone: row?.phone || "",
    team_size: row?.team_size || "",
    message: row?.message || "",
    status: row?.status || "new",
    forwarded: Boolean(row?.forwarded),
    updated_at:
      row?.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : row?.updated_at
          ? String(row.updated_at)
          : "",
    created_at:
      row?.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row?.created_at || ""),
  };
}

function getSupabaseRestHeaders(cfg, extra = {}) {
  return {
    apikey: cfg.supabaseServiceRoleKey,
    Authorization: `Bearer ${cfg.supabaseServiceRoleKey}`,
    Accept: "application/json",
    ...extra,
  };
}

async function callSupabaseRest(cfg, pathAndQuery, init = {}, fetchImpl = null) {
  const fetcher = fetchImpl || testFetchOverride || globalThis.fetch;
  if (typeof fetcher !== "function") {
    throw createSafeStorageError(
      "SUPABASE_REST_UNAVAILABLE",
      "SUPABASE_REST_UNAVAILABLE",
    );
  }
  const url = `${cfg.supabaseUrl}/rest/v1/${pathAndQuery}`;
  try {
    return await fetcher(url, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(LEADS_CONNECTION_TIMEOUT_MS),
    });
  } catch (error) {
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      throw createSafeStorageError("SUPABASE_REST_TIMEOUT", "SUPABASE_REST_TIMEOUT");
    }
    throw createSafeStorageError(
      "SUPABASE_REST_UNAVAILABLE",
      "SUPABASE_REST_UNAVAILABLE",
    );
  }
}

async function insertServiceLeadPg(executor, lead, { source, forwarded, now }) {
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
  throw createSafeStorageError("LEAD_REFERENCE_COLLISION", "LEAD_REFERENCE_COLLISION");
}

async function insertServiceLeadViaSupabaseRest(
  cfg,
  lead,
  { source, forwarded, now, fetchImpl = null },
) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const reference = generateLeadReference(now);
    const response = await callSupabaseRest(
      cfg,
      "service_leads",
      {
        method: "POST",
        headers: getSupabaseRestHeaders(cfg, {
          "Content-Type": "application/json",
          Prefer: "return=representation",
        }),
        body: JSON.stringify({
          reference,
          source,
          plan: lead.plan || "service",
          offer: lead.offer || "",
          interval: lead.interval || "",
          currency: lead.currency || "eur",
          country: lead.country || "",
          locale: lead.locale || "fr",
          timeline: lead.timeline || "",
          mode: lead.mode || "",
          name: lead.name || "",
          company: lead.company || "",
          email: lead.email || "",
          phone: lead.phone || "",
          team_size: lead.teamSize || "",
          message: lead.message || "",
          status: "new",
          forwarded: Boolean(forwarded),
        }),
      },
      fetchImpl,
    );

    if (response.status === 409 && attempt < 2) {
      continue;
    }
    if (!response.ok) {
      throw createSafeStorageError(
        "SUPABASE_REST_INSERT_FAILED",
        `SUPABASE_REST_HTTP_${response.status}`,
      );
    }

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    const row = Array.isArray(payload) ? payload[0] || {} : payload || {};
    return {
      id: row.id ?? null,
      reference: row.reference || reference,
      status: row.status || "new",
      forwarded: Boolean(row.forwarded ?? forwarded),
      createdAt: row.created_at
        ? new Date(row.created_at).toISOString()
        : now.toISOString(),
    };
  }
  throw createSafeStorageError("LEAD_REFERENCE_COLLISION", "LEAD_REFERENCE_COLLISION");
}

async function markServiceLeadForwardedPg(executor, reference, forwarded) {
  await ensureServiceLeadsSchema(executor);
  await executor.query("UPDATE service_leads SET forwarded = $2 WHERE reference = $1", [
    reference,
    Boolean(forwarded),
  ]);
}

async function markServiceLeadForwardedViaSupabaseRest(
  cfg,
  reference,
  forwarded,
  { fetchImpl = null } = {},
) {
  const response = await callSupabaseRest(
    cfg,
    `service_leads?reference=eq.${encodeURIComponent(reference)}`,
    {
      method: "PATCH",
      headers: getSupabaseRestHeaders(cfg, {
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      }),
      body: JSON.stringify({ forwarded: Boolean(forwarded) }),
    },
    fetchImpl,
  );
  if (!response.ok) {
    throw createSafeStorageError(
      "SUPABASE_REST_UPDATE_FAILED",
      `SUPABASE_REST_HTTP_${response.status}`,
    );
  }
}

async function listServiceLeadsPg(executor, { limit, status, offer }) {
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
      message, status, forwarded, created_at, updated_at
    FROM service_leads
    ${where}
    ORDER BY created_at DESC, id DESC
    LIMIT $${params.length}
  `;
  const result = await executor.query(sql, params);
  return (result?.rows || []).map(normalizeLeadRow);
}

async function listServiceLeadsViaSupabaseRest(
  cfg,
  { limit, status, offer },
  { fetchImpl = null } = {},
) {
  const safeLimit = Math.max(1, Math.min(200, Number(limit) || 50));
  const params = new URLSearchParams();
  params.set("select", SUPABASE_SELECT_COLUMNS);
  params.set("order", "created_at.desc,id.desc");
  params.set("limit", String(safeLimit));
  if (status) params.set("status", `eq.${status}`);
  if (offer) params.set("offer", `eq.${offer}`);

  const response = await callSupabaseRest(
    cfg,
    `service_leads?${params.toString()}`,
    {
      method: "GET",
      headers: getSupabaseRestHeaders(cfg),
    },
    fetchImpl,
  );
  if (!response.ok) {
    throw createSafeStorageError(
      "SUPABASE_REST_LIST_FAILED",
      `SUPABASE_REST_HTTP_${response.status}`,
    );
  }

  let rows;
  try {
    rows = await response.json();
  } catch {
    throw createSafeStorageError(
      "SUPABASE_REST_INVALID_JSON",
      "SUPABASE_REST_INVALID_JSON",
    );
  }
  return (Array.isArray(rows) ? rows : []).map(normalizeLeadRow);
}

async function runWithLeadsStorageFallback({ db, env, runPg, runSupabaseRest }) {
  if (db) return runPg(db);
  if (testPoolOverride) return runPg(testPoolOverride);

  const cfg = getLeadsDatabaseConfig(env);
  if (!cfg.configured) {
    throw createSafeStorageError(
      "LEADS_DATABASE_NOT_CONFIGURED",
      "LEADS_DATABASE_NOT_CONFIGURED",
    );
  }

  let lastConnectivityError = null;

  for (const url of cfg.postgresUrls) {
    try {
      const pool = getLeadsPool(env, url);
      return await runPg(pool);
    } catch (error) {
      if (isRetryablePgConnectionError(error)) {
        lastConnectivityError = error;
        continue;
      }
      throw error;
    }
  }

  if (cfg.supabaseRestConfigured) {
    return runSupabaseRest(cfg);
  }

  const safeCode =
    typeof lastConnectivityError?.code === "string" && lastConnectivityError.code
      ? lastConnectivityError.code
      : "LEADS_DB_UNREACHABLE";
  throw createSafeStorageError("LEADS_DATABASE_UNREACHABLE", safeCode);
}

export async function insertServiceLead(
  lead,
  {
    source = "dahka-services",
    forwarded = false,
    db = null,
    env = process.env,
    now = new Date(),
    fetchImpl = null,
  } = {},
) {
  return runWithLeadsStorageFallback({
    db,
    env,
    runPg: (executor) => insertServiceLeadPg(executor, lead, { source, forwarded, now }),
    runSupabaseRest: (cfg) =>
      insertServiceLeadViaSupabaseRest(cfg, lead, { source, forwarded, now, fetchImpl }),
  });
}

export async function markServiceLeadForwarded(
  reference,
  forwarded,
  { db = null, env = process.env, fetchImpl = null } = {},
) {
  return runWithLeadsStorageFallback({
    db,
    env,
    runPg: (executor) => markServiceLeadForwardedPg(executor, reference, forwarded),
    runSupabaseRest: (cfg) =>
      markServiceLeadForwardedViaSupabaseRest(cfg, reference, forwarded, { fetchImpl }),
  });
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

export function normalizeLeadStatusUpdate({ reference, status } = {}) {
  const ref = typeof reference === "string" ? reference.trim().toUpperCase() : "";
  if (!LEAD_REFERENCE_PATTERN.test(ref)) {
    return { ok: false, error: "reference" };
  }
  const value = typeof status === "string" ? status.trim().toLowerCase() : "";
  if (!LEAD_STATUSES.includes(value)) {
    return { ok: false, error: "status" };
  }
  return { ok: true, update: { reference: ref, status: value } };
}

export async function updateServiceLeadStatus(
  { reference, status } = {},
  { db = null, env = process.env, fetchImpl = null, now = new Date() } = {},
) {
  const check = normalizeLeadStatusUpdate({ reference, status });
  if (!check.ok) {
    throw createSafeStorageError("INVALID_LEAD_STATUS_UPDATE", check.error);
  }
  const update = { ...check.update, now };
  return runWithLeadsStorageFallback({
    db,
    env,
    runPg: (executor) => updateServiceLeadStatusPg(executor, update),
    runSupabaseRest: (cfg) =>
      updateServiceLeadStatusViaSupabaseRest(cfg, update, { fetchImpl }),
  });
}

async function updateServiceLeadStatusPg(executor, { reference, status, now }) {
  await ensureServiceLeadsSchema(executor);
  const result = await executor.query(
    `
    UPDATE service_leads
       SET status = $2, updated_at = $3
     WHERE reference = $1
    RETURNING id, reference, source, plan, offer, interval, currency, country,
              locale, timeline, mode, name, company, email, phone, team_size,
              message, status, forwarded, created_at, updated_at
    `,
    [reference, status, now],
  );
  const row = result?.rows?.[0];
  return row ? normalizeLeadRow(row) : null;
}

async function updateServiceLeadStatusViaSupabaseRest(
  cfg,
  { reference, status, now },
  { fetchImpl = null } = {},
) {
  const response = await callSupabaseRest(
    cfg,
    `service_leads?reference=eq.${encodeURIComponent(reference)}`,
    {
      method: "PATCH",
      headers: getSupabaseRestHeaders(cfg, {
        "Content-Type": "application/json",
        Prefer: "return=representation",
      }),
      body: JSON.stringify({ status, updated_at: now.toISOString() }),
    },
    fetchImpl,
  );
  if (!response.ok) {
    throw createSafeStorageError(
      "SUPABASE_REST_UPDATE_FAILED",
      `SUPABASE_REST_HTTP_${response.status}`,
    );
  }
  let rows;
  try {
    rows = await response.json();
  } catch {
    throw createSafeStorageError(
      "SUPABASE_REST_INVALID_JSON",
      "SUPABASE_REST_INVALID_JSON",
    );
  }
  const row = Array.isArray(rows) ? rows[0] : null;
  return row ? normalizeLeadRow(row) : null;
}

export async function listServiceLeads(
  { limit = 50, status = "", offer = "" } = {},
  { db = null, env = process.env, fetchImpl = null } = {},
) {
  return runWithLeadsStorageFallback({
    db,
    env,
    runPg: (executor) => listServiceLeadsPg(executor, { limit, status, offer }),
    runSupabaseRest: (cfg) =>
      listServiceLeadsViaSupabaseRest(cfg, { limit, status, offer }, { fetchImpl }),
  });
}

export const saveLead = insertServiceLead;
export const listLeads = listServiceLeads;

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
