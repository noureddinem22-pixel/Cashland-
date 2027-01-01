import { randomUUID } from "node:crypto";
import { jsonError, jsonOk } from "../../../../lib/http.js";
import { isSameOrigin } from "../../../../lib/origin.js";
import { buildInventory } from "../../../../lib/ai/handler.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const requestId = randomUUID();
  if (!isSameOrigin(request)) {
    return jsonError(
      "Origine de la requête non autorisée.",
      403,
      requestId,
      "CROSS_ORIGIN_FORBIDDEN",
    );
  }
  // No implicit probe: loading the catalogue must not send credentials upstream.
  return jsonOk(buildInventory({ env: process.env }));
}
