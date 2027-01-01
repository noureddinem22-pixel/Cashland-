import { randomUUID } from "node:crypto";
import { jsonError, jsonOk, readJsonBody } from "../../../../lib/http.js";
import { authenticateLeadsAdmin } from "../../../../lib/leads-admin-auth.js";
import {
  formatLeadsCsv,
  getLeadsDatabaseConfig,
  listServiceLeads,
  normalizeLeadListFilters,
  normalizeLeadStatusUpdate,
  updateServiceLeadStatus,
} from "../../../../lib/leads-store.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 45;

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

// A lead that can only be read is a lead nobody works: this endpoint is the one
// place the pipeline advances (new -> contacted -> qualified -> won/archived).
export async function PATCH(request) {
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

  let body;
  try {
    body = await readJsonBody(request, { maxBytes: 8192 });
  } catch (error) {
    const tooLarge = error?.code === "REQUEST_TOO_LARGE";
    const response = jsonError(
      tooLarge ? "Corps de requête trop volumineux." : "Corps JSON invalide.",
      tooLarge ? 413 : 400,
      requestId,
      tooLarge ? "REQUEST_TOO_LARGE" : "INVALID_JSON",
    );
    response.headers.set("X-Request-Id", requestId);
    return response;
  }

  const check = normalizeLeadStatusUpdate(body || {});
  if (!check.ok) {
    const response = jsonError(
      "Mise à jour de lead invalide.",
      400,
      requestId,
      "INVALID_LEAD_UPDATE",
      { field: check.error },
    );
    response.headers.set("X-Request-Id", requestId);
    return response;
  }

  try {
    const lead = await updateServiceLeadStatus(check.update);
    if (!lead) {
      const response = jsonError(
        "Aucun lead avec cette référence.",
        404,
        requestId,
        "LEAD_NOT_FOUND",
      );
      response.headers.set("X-Request-Id", requestId);
      return response;
    }
    return jsonOk({ ok: true, lead }, { "X-Request-Id": requestId });
  } catch (error) {
    console.error("admin leads update failed", requestId, {
      type: error?.name || "Error",
      code: typeof error?.code === "string" ? error.code : undefined,
    });
    const response = jsonError(
      "Impossible de mettre à jour le lead.",
      502,
      requestId,
      "LEADS_UPDATE_FAILED",
    );
    response.headers.set("X-Request-Id", requestId);
    return response;
  }
}
