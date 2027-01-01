import { randomUUID } from "node:crypto";
import { jsonError, jsonOk, readJsonBody } from "../http.js";
import { isSameOrigin } from "../origin.js";
import { calculateCalc } from "./engine.js";

// One HTTP contract for every /lib/calc calculator: same-origin, body-capped,
// no-store, stable error codes. Each route file is a three-line wrapper, so a
// new calculator never re-implements the guard rails.
export const CALC_ROUTE_CODES = Object.freeze({
  INVALID_INPUT: "CALC_INVALID_INPUT",
  CROSS_ORIGIN: "CROSS_ORIGIN_FORBIDDEN",
  TOO_LARGE: "REQUEST_TOO_LARGE",
  INVALID_JSON: "INVALID_JSON",
  FAILED: "CALC_FAILED",
});

export function calcRouteHandlers(spec, appName) {
  const app = appName || `${spec.id}-clair`;

  async function GET() {
    return jsonOk({
      app,
      calculator: spec.id,
      currency: spec.defaultCurrency,
      fields: spec.fields.map((field) => ({
        key: field.key,
        type: field.type,
        default: field.default,
      })),
      outputs: spec.outputs.map((output) => output.key),
    });
  }

  async function POST(request) {
    const requestId = randomUUID();

    if (!isSameOrigin(request)) {
      return jsonError(
        "Origine de la requête non autorisée.",
        403,
        requestId,
        CALC_ROUTE_CODES.CROSS_ORIGIN,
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
          CALC_ROUTE_CODES.TOO_LARGE,
        );
      }
      return jsonError("Corps JSON invalide.", 400, requestId, CALC_ROUTE_CODES.INVALID_JSON);
    }

    try {
      const source = body?.input ?? body ?? {};
      const outcome = calculateCalc(spec, source);
      if (!outcome.ok) {
        return jsonError(
          "Entrée de calcul invalide.",
          400,
          requestId,
          CALC_ROUTE_CODES.INVALID_INPUT,
          { fields: outcome.errors },
        );
      }
      return jsonOk(
        {
          app,
          calculator: spec.id,
          currency: outcome.currency,
          outputs: outcome.outputs,
          flags: outcome.flags,
        },
        { "X-Request-Id": requestId },
      );
    } catch (error) {
      console.error("calculator failed", spec.id, requestId, {
        type: error?.name || "Error",
      });
      return jsonError(
        "Le calcul n'a pas pu s'exécuter.",
        500,
        requestId,
        CALC_ROUTE_CODES.FAILED,
      );
    }
  }

  return { GET, POST };
}
