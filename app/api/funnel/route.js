import { randomUUID } from "node:crypto";
import {
  incrementFunnelCounter,
  isFunnelEvent,
  listFunnelCounters,
  summarizeFunnel,
} from "../../../lib/funnel.js";
import { authenticateLeadsAdmin } from "../../../lib/leads-admin-auth.js";
import { jsonError, jsonOk, readJsonBody } from "../../../lib/http.js";
import { isSameOrigin } from "../../../lib/origin.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST : incrémente un compteur agrégé du jour. Seul le nom d'événement
// allowlisté est lu ; tout le reste du corps est ignoré, aucune adresse IP,
// aucun cookie et aucune propriété ne sont stockés.
export async function POST(request) {
  const requestId = randomUUID();
  if (!isSameOrigin(request)) {
    return jsonError(
      "Origine de la requête non autorisée.",
      403,
      requestId,
      "CROSS_ORIGIN_FORBIDDEN",
    );
  }
  let body;
  try {
    body = await readJsonBody(request, { maxBytes: 1024 });
  } catch (error) {
    if (error?.code === "REQUEST_TOO_LARGE") {
      return jsonError(
        "Corps de requête trop volumineux.",
        413,
        requestId,
        "REQUEST_TOO_LARGE",
      );
    }
    return jsonError("Corps JSON invalide.", 400, requestId, "INVALID_JSON");
  }
  if (!isFunnelEvent(body?.name)) {
    return jsonError("Événement inconnu.", 400, requestId, "INVALID_EVENT");
  }
  const result = await incrementFunnelCounter(body.name);
  return jsonOk(
    { recorded: result.recorded, reason: result.reason },
    { "X-Request-Id": requestId },
  );
}

// GET : lecture des compteurs agrégés, réservée à l'administration
// (même jeton Bearer que les leads). Aucune donnée personnelle n'existe
// dans ces compteurs.
export async function GET(request) {
  const requestId = randomUUID();
  const auth = authenticateLeadsAdmin(request);
  if (!auth.ok) {
    return jsonError(auth.message, auth.status, requestId, auth.code);
  }
  const url = new URL(request.url);
  const days = Number(url.searchParams.get("days") || 30);
  try {
    const result = await listFunnelCounters({ days });
    if (!result.configured) {
      return jsonError(
        "Compteurs non configurés : aucune base PostgreSQL n'est reliée.",
        503,
        requestId,
        "FUNNEL_NOT_CONFIGURED",
      );
    }
    return jsonOk(
      {
        days: result.days,
        rows: result.rows,
        summary: summarizeFunnel(result.rows),
      },
      { "X-Request-Id": requestId },
    );
  } catch {
    return jsonError(
      "Lecture des compteurs impossible.",
      503,
      requestId,
      "FUNNEL_READ_FAILED",
    );
  }
}
