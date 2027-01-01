import { randomUUID } from "node:crypto";
import {
  funnelErrorCode,
  incrementFunnelCounter,
  isFunnelEvent,
  listFunnelCounters,
  summarizeFunnel,
} from "../../../lib/funnel.js";
import { authenticateLeadsAdmin } from "../../../lib/leads-admin-auth.js";
import {
  acquisitionInputFromCounters,
  buildAcquisitionView,
} from "../../../lib/revenue/acquisition.js";
import { readMeasuredRevenue } from "../../../lib/revenue/ledger.js";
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
// dans ces compteurs. Le revenu mesuré et le croisement sont joints pour que la
// tour et l'API lisent la même vérité, sans jamais inventer un taux.
export function createFunnelGetHandler({
  env = process.env,
  pool = null,
  readRevenue = null,
} = {}) {
  const revenueReader = readRevenue ?? (() => readMeasuredRevenue({ env }));
  return async function GET(request) {
    const requestId = randomUUID();
    const auth = authenticateLeadsAdmin(request, env);
    if (!auth.ok) {
      return jsonError(auth.message, auth.status, requestId, auth.code);
    }
    const url = new URL(request.url);
    const days = Number(url.searchParams.get("days") || 30);
    try {
      const result = await listFunnelCounters({ days, env, pool });
      if (!result.configured) {
        return jsonError(
          "Compteurs non configurés : aucune base PostgreSQL n'est reliée.",
          503,
          requestId,
          "FUNNEL_NOT_CONFIGURED",
        );
      }
      // Le revenu vient du registre de facturation, pas d'un objectif : quand il
      // n'est pas lisible, le croisement dit « non mesuré » au lieu d'un zéro.
      const measured = await revenueReader();
      return jsonOk(
        {
          days: result.days,
          rows: result.rows,
          summary: summarizeFunnel(result.rows),
          revenue: measured,
          acquisition: buildAcquisitionView({
            funnel: acquisitionInputFromCounters(result),
            measured,
          }),
        },
        { "X-Request-Id": requestId },
      );
    } catch (error) {
      // Un échec muet ne disait pas quoi corriger : le SQLSTATE est journalisé
      // et renvoyé à l'administration, jamais le message brut du pilote.
      const sqlState = funnelErrorCode(error);
      console.error("[funnel] read failed", sqlState, error?.message);
      return jsonError(
        "Lecture des compteurs impossible.",
        503,
        requestId,
        "FUNNEL_READ_FAILED",
        { sqlState },
      );
    }
  };
}

export const GET = createFunnelGetHandler();
