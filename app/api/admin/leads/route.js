import { randomUUID } from "node:crypto";
import { jsonError, jsonOk } from "../../../../lib/http.js";
import { authenticateLeadsAdmin } from "../../../../lib/leads-admin-auth.js";
import {
  formatLeadsCsv,
  getLeadsDatabaseConfig,
  listServiceLeads,
  normalizeLeadListFilters,
} from "../../../../lib/leads-store.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

export async function GET(request) {
  const requestId = randomUUID();

  const auth = authenticateLeadsAdmin(request);
  if (!auth.ok) {
    const response = jsonError(auth.message, auth.status, requestId, auth.code);
    if (auth.status === 401) {
      response.headers.set("WWW-Authenticate", 'Bearer realm="dahka-admin-leads"');
    }
    response.headers.set("X-Request-Id", requestId);
    return response;
  }

  const dbConfig = getLeadsDatabaseConfig();
  if (!dbConfig.configured) {
    const response = jsonError(
      "La base PostgreSQL des leads n'est pas configurée.",
      503,
      requestId,
      "LEADS_DB_NOT_CONFIGURED",
    );
    response.headers.set("X-Request-Id", requestId);
    return response;
  }

  const url = new URL(request.url);
  const format = (url.searchParams.get("format") || "json").trim().toLowerCase();
  if (format !== "json" && format !== "csv") {
    const response = jsonError(
      "Format non supporté (json ou csv attendu).",
      400,
      requestId,
      "INVALID_FORMAT",
    );
    response.headers.set("X-Request-Id", requestId);
    return response;
  }

  const filterCheck = normalizeLeadListFilters({
    limit: url.searchParams.get("limit"),
    status: url.searchParams.get("status"),
    offer: url.searchParams.get("offer"),
  });
  if (!filterCheck.ok) {
    const response = jsonError(
      "Paramètre de filtre invalide.",
      400,
      requestId,
      "INVALID_FILTER",
      { field: filterCheck.error },
    );
    response.headers.set("X-Request-Id", requestId);
    return response;
  }

  try {
    const leads = await listServiceLeads(filterCheck.filters);
    if (format === "csv") {
      return new Response(formatLeadsCsv(leads), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="dahka-leads.csv"',
          "Cache-Control": "no-store",
          "X-Request-Id": requestId,
        },
      });
    }
    return jsonOk(
      { ok: true, count: leads.length, leads },
      { "X-Request-Id": requestId },
    );
  } catch (error) {
    console.error("admin leads fetch failed", requestId, {
      type: error?.name || "Error",
      code: typeof error?.code === "string" ? error.code : undefined,
    });
    const response = jsonError(
      "Impossible de lire les leads.",
      502,
      requestId,
      "LEADS_READ_FAILED",
    );
    response.headers.set("X-Request-Id", requestId);
    return response;
  }
}
