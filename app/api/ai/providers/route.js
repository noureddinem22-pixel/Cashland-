import { randomUUID } from "node:crypto";
import { jsonError, jsonOk } from "../../../../lib/http.js";
import { isSameOrigin } from "../../../../lib/origin.js";
import { authenticateAiControl } from "../../../../lib/ai/auth.js";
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

  const auth = authenticateAiControl(request, process.env);
  if (!auth.ok) {
    const response = jsonError(
      "Accès au centre de contrôle IA requis.",
      auth.status,
      requestId,
      auth.code,
    );
    if (auth.status === 401) {
      response.headers.set("WWW-Authenticate", 'Bearer realm="dahka-ai"');
    }
    return response;
  }

  // No implicit probe: loading the catalogue must not send credentials upstream.
  return jsonOk(buildInventory({ env: process.env }));
}
