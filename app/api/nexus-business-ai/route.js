import { randomUUID } from "node:crypto";
import { jsonError, jsonOk, readJsonBody } from "../../../lib/http.js";
import { isSameOrigin } from "../../../lib/origin.js";
import {
  NEXUS_BREAKDOWN_MAX,
  NEXUS_DEFAULTS,
  NEXUS_NEED_SIGNALS,
  NEXUS_TIMELINES,
  calculateNexus,
} from "../../../lib/nexus/engine.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 10;

const APP_NAME = "nexus-business-ai";

export async function GET() {
  return jsonOk({
    app: APP_NAME,
    mode: "qualification",
    timelines: NEXUS_TIMELINES,
    signals: NEXUS_NEED_SIGNALS,
    breakdownMax: NEXUS_BREAKDOWN_MAX,
    defaults: NEXUS_DEFAULTS,
  });
}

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
    body = await readJsonBody(request, { maxBytes: 64 * 1024 });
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

  try {
    const outcome = calculateNexus(body?.input ?? {});
    if (!outcome.ok) {
      return jsonError(
        "Profil de prospect invalide.",
        400,
        requestId,
        "NEXUS_INVALID_INPUT",
        { fields: outcome.errors },
      );
    }
    return jsonOk({ app: APP_NAME, result: outcome.result }, {
      "X-Request-Id": requestId,
    });
  } catch (error) {
    console.error("nexus qualification failed", requestId, {
      type: error?.name || "Error",
    });
    return jsonError(
      "La qualification n'a pas pu s'exécuter.",
      500,
      requestId,
      "NEXUS_FAILED",
    );
  }
}
