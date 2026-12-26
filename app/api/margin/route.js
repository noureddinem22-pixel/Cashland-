import { randomUUID } from "node:crypto";
import { jsonError, jsonOk, readJsonBody } from "../../../lib/http.js";
import { isSameOrigin } from "../../../lib/origin.js";
import {
  MARGIN_CURRENCIES,
  MARGIN_DEFAULTS,
  MARGIN_FIELDS,
  calculateMargin,
} from "../../../lib/margin/engine.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 10;

const APP_NAME = "marge-nette";

export async function GET() {
  return jsonOk({
    app: APP_NAME,
    currencies: MARGIN_CURRENCIES,
    fields: MARGIN_FIELDS.map((field) => ({
      name: field.name,
      group: field.group,
      type: field.type,
      min: field.min,
      max: field.max,
      step: field.step,
      defaultValue: MARGIN_DEFAULTS[field.name],
    })),
    defaults: MARGIN_DEFAULTS,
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
    body = await readJsonBody(request, { maxBytes: 16 * 1024 });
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
    const outcome = calculateMargin(body?.input ?? {});
    if (!outcome.ok) {
      return jsonError(
        "Entrée de calcul invalide.",
        400,
        requestId,
        "MARGIN_INVALID_INPUT",
        { fields: outcome.errors },
      );
    }
    return jsonOk(
      { app: APP_NAME, result: outcome.result },
      { "X-Request-Id": requestId },
    );
  } catch (error) {
    console.error("margin calculation failed", requestId, {
      type: error?.name || "Error",
    });
    return jsonError(
      "Le calcul n'a pas pu s'exécuter.",
      500,
      requestId,
      "MARGIN_FAILED",
    );
  }
}
