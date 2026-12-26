import { randomUUID } from "node:crypto";
import { jsonError, jsonOk, readJsonBody } from "../../../lib/http.js";
import { isSameOrigin } from "../../../lib/origin.js";
import {
  MAX_VAT_LINES,
  VAT_AMOUNT_DEFAULTS,
  VAT_BASES,
  VAT_CURRENCIES,
  VAT_INVOICE_DEFAULTS,
  VAT_RATES,
  VAT_ROUNDING,
  calculateVat,
} from "../../../lib/vat/engine.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 10;

const APP_NAME = "tva-claire";

export async function GET() {
  return jsonOk({
    app: APP_NAME,
    currencies: VAT_CURRENCIES,
    rates: VAT_RATES,
    bases: VAT_BASES,
    rounding: VAT_ROUNDING,
    maxLines: MAX_VAT_LINES,
    amountDefaults: VAT_AMOUNT_DEFAULTS,
    invoiceDefaults: VAT_INVOICE_DEFAULTS,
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
    const outcome = calculateVat(body?.input ?? {});
    if (!outcome.ok) {
      return jsonError(
        "Entrée de calcul invalide.",
        400,
        requestId,
        "VAT_INVALID_INPUT",
        { fields: outcome.errors },
      );
    }
    return jsonOk(
      { app: APP_NAME, mode: outcome.mode, result: outcome.result },
      { "X-Request-Id": requestId },
    );
  } catch (error) {
    console.error("vat calculation failed", requestId, {
      type: error?.name || "Error",
    });
    return jsonError(
      "Le calcul n'a pas pu s'exécuter.",
      500,
      requestId,
      "VAT_FAILED",
    );
  }
}
