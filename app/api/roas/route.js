import { randomUUID } from "node:crypto";
import { jsonError, jsonOk, readJsonBody } from "../../../lib/http.js";
import { isSameOrigin } from "../../../lib/origin.js";
import {
  MAX_ROAS_LINES,
  ROAS_CURRENCIES,
  ROAS_DEFAULTS,
  ROAS_GLOBAL_FIELDS,
  ROAS_LINE_FIELDS,
  calculateRoas,
} from "../../../lib/roas/engine.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 10;

const APP_NAME = "roas-claire";

export async function GET() {
  return jsonOk({
    app: APP_NAME,
    currencies: ROAS_CURRENCIES,
    maxLines: MAX_ROAS_LINES,
    globalFields: ROAS_GLOBAL_FIELDS,
    lineFields: ROAS_LINE_FIELDS,
    defaults: ROAS_DEFAULTS,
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
    const outcome = calculateRoas(body?.input ?? {});
    if (!outcome.ok) {
      return jsonError(
        "Entrée de calcul invalide.",
        400,
        requestId,
        "ROAS_INVALID_INPUT",
        { fields: outcome.errors },
      );
    }
    return jsonOk({ app: APP_NAME, result: outcome.result }, {
      "X-Request-Id": requestId,
    });
  } catch (error) {
    console.error("roas calculation failed", requestId, {
      type: error?.name || "Error",
    });
    return jsonError(
      "Le calcul n'a pas pu s'exécuter.",
      500,
      requestId,
      "ROAS_FAILED",
    );
  }
}
