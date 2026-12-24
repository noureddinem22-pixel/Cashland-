import assert from "node:assert/strict";
import test from "node:test";
import { GET as adminGet } from "../app/api/admin/leads/route.js";
import { POST as leadsPost } from "../app/api/leads/route.js";
import { authenticateLeadsAdmin, safeTokenEqual } from "../lib/leads-admin-auth.js";
import { resetLeadRateLimit } from "../lib/leads-rate-limit.js";
import {
  escapeCsvCell,
  formatLeadsCsv,
  generateLeadReference,
  LEAD_REFERENCE_PATTERN,
  resetLeadsPoolForTesting,
  resolveLeadsPoolConfig,
  setLeadsPoolForTesting,
} from "../lib/leads-store.js";

function createFakeLeadsPool() {
  const rows = [];
  const queries = [];
  return {
    rows,
    queries,
    async query(sql, params = []) {
      queries.push({ sql, params });
      if (/CREATE TABLE IF NOT EXISTS service_leads/i.test(sql)) {
        return { rows: [] };
      }
      if (/CREATE INDEX IF NOT EXISTS/i.test(sql)) {
        return { rows: [] };
      }
      if (/INSERT INTO service_leads/i.test(sql)) {
        const record = {
          id: rows.length + 1,
          reference: params[0],
          source: params[1],
          plan: params[2],
          offer: params[3],
          interval: params[4],
          currency: params[5],
          country: params[6],
          locale: params[7],
          timeline: params[8],
          mode: params[9],
          name: params[10],
          company: params[11],
          email: params[12],
          phone: params[13],
          team_size: params[14],
          message: params[15],
          status: "new",
          forwarded: Boolean(params[16]),
          created_at: new Date("2026-12-24T19:00:00.000Z"),
        };
        rows.unshift(record);
        return {
          rows: [
            {
              id: record.id,
              reference: record.reference,
              status: record.status,
              forwarded: record.forwarded,
              created_at: record.created_at,
            },
          ],
        };
      }
      if (/UPDATE service_leads SET forwarded/i.test(sql)) {
        const target = rows.find((r) => r.reference === params[0]);
        if (target) target.forwarded = Boolean(params[1]);
        return { rows: [] };
      }
      if (/SELECT[\s\S]+FROM service_leads/i.test(sql)) {
        let filtered = [...rows];
        const limit = Number(params[params.length - 1]) || 50;
        let idx = 0;
        if (/status = \$/i.test(sql)) {
          const val = params[idx++];
          filtered = filtered.filter((r) => r.status === val);
        }
        if (/offer = \$/i.test(sql)) {
          const val = params[idx++];
          filtered = filtered.filter((r) => r.offer === val);
        }
        return { rows: filtered.slice(0, limit) };
      }
      return { rows: [] };
    },
  };
}

function makeLeadPostRequest(payload, ip = "198.51.100.42") {
  return new Request("https://dahka.example/api/leads", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://dahka.example",
      host: "dahka.example",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(payload),
  });
}

function makeAdminRequest(query = "", token = "") {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  return new Request(`https://dahka.example/api/admin/leads${query}`, {
    method: "GET",
    headers,
  });
}

test("generateLeadReference formats DHK-YYYYMMDD-XXXXXX in UTC", () => {
  const ref = generateLeadReference(new Date("2026-12-24T10:00:00.000Z"));
  assert.match(ref, LEAD_REFERENCE_PATTERN);
  assert.ok(ref.startsWith("DHK-20261224-"));
});

test("CSV escaping neutralizes formula injection (=, +, -, @, tab, cr)", () => {
  assert.equal(escapeCsvCell("=CMD|' /C calc'!A0"), "'=CMD|' /C calc'!A0");
  assert.equal(escapeCsvCell("+213555000000"), "'+213555000000");
  assert.equal(escapeCsvCell("-1+1"), "'-1+1");
  assert.equal(escapeCsvCell("@SUM(A1:A2)"), "'@SUM(A1:A2)");
  assert.equal(escapeCsvCell("  =1+1"), "'  =1+1");
  assert.equal(escapeCsvCell('Bonjour, "DAHKA"'), '"Bonjour, ""DAHKA"""');
  const csv = formatLeadsCsv([
    {
      reference: "DHK-20261224-A1B2C3",
      created_at: "2026-12-24T19:00:00.000Z",
      status: "new",
      source: "dahka-services",
      plan: "service",
      offer: "automation",
      interval: "",
      currency: "dzd",
      country: "DZ",
      locale: "dz",
      timeline: "urgent",
      mode: "ecommerce",
      name: "=HYPERLINK()",
      company: "Boutique Oran",
      email: "client@example.test",
      phone: "+213555000000",
      team_size: "",
      forwarded: false,
      message: "Besoin automatisation WhatsApp",
    },
  ]);
  assert.ok(csv.startsWith("reference,created_at,status,"));
  assert.ok(csv.includes("'=HYPERLINK()"));
  assert.ok(csv.includes("'+213555000000"));
});

test("authenticateLeadsAdmin fails closed with 503 when unset and 401 when invalid", () => {
  assert.equal(safeTokenEqual("abc", "abc"), true);
  assert.equal(safeTokenEqual("abc", "abcd"), false);

  const unset = authenticateLeadsAdmin(makeAdminRequest(), {});
  assert.equal(unset.ok, false);
  assert.equal(unset.status, 503);
  assert.equal(unset.code, "LEADS_ADMIN_NOT_CONFIGURED");

  const shortToken = authenticateLeadsAdmin(makeAdminRequest("", "short"), {
    LEADS_ADMIN_TOKEN: "short",
  });
  assert.equal(shortToken.status, 503);

  const env = { LEADS_ADMIN_TOKEN: "secret-admin-token-0123456789abcdef" };
  assert.equal(authenticateLeadsAdmin(makeAdminRequest(), env).status, 401);
  assert.equal(
    authenticateLeadsAdmin(makeAdminRequest("", "wrong-token-0123456789"), env).status,
    401,
  );
  assert.equal(
    authenticateLeadsAdmin(
      makeAdminRequest("", "secret-admin-token-0123456789abcdef"),
      env,
    ).ok,
    true,
  );
});

test("POST /api/leads stores in PostgreSQL (HTTP 201 + DHK-...) and GET /api/admin/leads exports JSON and CSV", async () => {
  const saved = {
    POSTGRES_URL: process.env.POSTGRES_URL,
    DATABASE_URL: process.env.DATABASE_URL,
    LEADS_WEBHOOK_URL: process.env.LEADS_WEBHOOK_URL,
    LEADS_ADMIN_TOKEN: process.env.LEADS_ADMIN_TOKEN,
    ADMIN_API_TOKEN: process.env.ADMIN_API_TOKEN,
  };
  const fakePool = createFakeLeadsPool();
  resetLeadRateLimit();
  setLeadsPoolForTesting(fakePool);

  try {
    process.env.POSTGRES_URL = "postgres://user:placeholder@example.test:5432/dahka";
    delete process.env.DATABASE_URL;
    delete process.env.LEADS_WEBHOOK_URL;
    process.env.LEADS_ADMIN_TOKEN = "admin-token-test-0123456789abcdef";
    delete process.env.ADMIN_API_TOKEN;

    const postRes = await leadsPost(
      makeLeadPostRequest({
        plan: "service",
        offer: "automation",
        currency: "dzd",
        timeline: "urgent",
        locale: "dz",
        mode: "ecommerce",
        name: "=Test Client",
        company: "Atelier Alger",
        email: "atelier@example.test",
        phone: "+213 555 12 34 56",
        message: "Automatisation boutique Shopify + WhatsApp en darija algérienne.",
        consent: true,
      }),
    );

    assert.equal(postRes.status, 201);
    const postData = await postRes.json();
    assert.equal(postData.ok, true);
    assert.equal(postData.stored, true);
    assert.equal(postData.forwarded, false);
    assert.equal(postData.status, "new");
    assert.match(postData.reference, LEAD_REFERENCE_PATTERN);
    assert.equal(fakePool.rows.length, 1);
    assert.equal(fakePool.rows[0].mode, "ecommerce");
    assert.equal(fakePool.rows[0].locale, "dz");
    assert.equal(fakePool.rows[0].phone, "+213 555 12 34 56");

    // Admin fail-closed without token -> 401
    const unauth = await adminGet(makeAdminRequest());
    assert.equal(unauth.status, 401);

    // Admin JSON -> 200
    const jsonRes = await adminGet(
      makeAdminRequest(
        "?offer=automation&status=new&limit=10",
        process.env.LEADS_ADMIN_TOKEN,
      ),
    );
    assert.equal(jsonRes.status, 200);
    const jsonData = await jsonRes.json();
    assert.equal(jsonData.ok, true);
    assert.equal(jsonData.count, 1);
    assert.equal(jsonData.leads[0].reference, postData.reference);
    assert.equal(jsonData.leads[0].mode, "ecommerce");

    // Admin CSV -> 200 + formula neutralization
    const csvRes = await adminGet(
      makeAdminRequest("?format=csv", process.env.LEADS_ADMIN_TOKEN),
    );
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers.get("content-type") || "", /text\/csv/i);
    assert.equal(csvRes.headers.get("cache-control"), "no-store");
    const csvText = await csvRes.text();
    assert.ok(csvText.includes(postData.reference));
    assert.ok(csvText.includes("'=Test Client"));
    assert.ok(csvText.includes("'+213 555 12 34 56"));

    // Invalid format -> 400
    const badFmt = await adminGet(
      makeAdminRequest("?format=xml", process.env.LEADS_ADMIN_TOKEN),
    );
    assert.equal(badFmt.status, 400);

    // Invalid status filter -> 400
    const badFilter = await adminGet(
      makeAdminRequest("?status=bogus", process.env.LEADS_ADMIN_TOKEN),
    );
    assert.equal(badFilter.status, 400);

    // Unset admin token -> 503
    delete process.env.LEADS_ADMIN_TOKEN;
    const disabled = await adminGet(makeAdminRequest());
    assert.equal(disabled.status, 503);
  } finally {
    resetLeadsPoolForTesting();
    resetLeadRateLimit();
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

test("POST /api/leads keeps HTTP 503 LEADS_NOT_CONFIGURED when neither DB nor webhook is configured", async () => {
  const saved = {
    POSTGRES_URL: process.env.POSTGRES_URL,
    DATABASE_URL: process.env.DATABASE_URL,
    LEADS_WEBHOOK_URL: process.env.LEADS_WEBHOOK_URL,
  };
  resetLeadRateLimit();
  resetLeadsPoolForTesting();
  try {
    delete process.env.POSTGRES_URL;
    delete process.env.DATABASE_URL;
    delete process.env.LEADS_WEBHOOK_URL;
    const res = await leadsPost(
      makeLeadPostRequest(
        {
          plan: "service",
          offer: "diagnostic",
          currency: "eur",
          name: "Amina",
          email: "amina@example.test",
          message: "Besoin d'un diagnostic technique complet de notre site.",
          consent: true,
        },
        "198.51.100.77",
      ),
    );
    assert.equal(res.status, 503);
    const data = await res.json();
    assert.equal(data.code, "LEADS_NOT_CONFIGURED");
  } finally {
    resetLeadRateLimit();
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

test("resolveLeadsPoolConfig handles Supabase pooler sslmode=require while keeping strict TLS for standard hosts", () => {
  const supabasePoolerUrl =
    "postgres://aws-0-eu-central-1.pooler.supabase.com:6543/postgres?sslmode=require&supa=base-pooler.x";
  const supabaseCfg = resolveLeadsPoolConfig({
    POSTGRES_URL: supabasePoolerUrl,
  });
  assert.equal(supabaseCfg.ssl.rejectUnauthorized, false);
  assert.match(supabaseCfg.connectionString, /uselibpqcompat=true/);
  assert.match(supabaseCfg.connectionString, /sslmode=require/);

  const supabaseStrict = resolveLeadsPoolConfig({
    POSTGRES_URL:
      "postgres://aws-0-eu-central-1.pooler.supabase.com:6543/postgres?sslmode=verify-full",
  });
  assert.equal(supabaseStrict.ssl.rejectUnauthorized, true);

  const standardCfg = resolveLeadsPoolConfig({
    POSTGRES_URL: "postgres://ep-demo.neon.tech/neondb?sslmode=require",
  });
  assert.equal(standardCfg.ssl.rejectUnauthorized, true);
  assert.doesNotMatch(standardCfg.connectionString, /uselibpqcompat=true/);

  const customCaCfg = resolveLeadsPoolConfig({
    POSTGRES_URL: supabasePoolerUrl,
    POSTGRES_CA_CERT: "-----BEGIN CERTIFICATE-----\\nDEMO\\n-----END CERTIFICATE-----",
  });
  assert.equal(customCaCfg.ssl.rejectUnauthorized, true);
  assert.match(customCaCfg.ssl.ca, /BEGIN CERTIFICATE/);

  const disabledCfg = resolveLeadsPoolConfig({
    POSTGRES_URL: "postgres://localhost:5432/testdb",
    DATABASE_SSL: "disable",
  });
  assert.equal(disabledCfg.ssl, false);
});
