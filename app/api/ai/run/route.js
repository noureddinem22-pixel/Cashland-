import { randomUUID } from "node:crypto";
import { HttpError, jsonError, jsonOk, readJsonBody } from "../../../../lib/http.js";
import { isSameOrigin } from "../../../../lib/origin.js";
import { authenticateAiControl } from "../../../../lib/ai/auth.js";
import { handleRun } from "../../../../lib/ai/handler.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// A run may probe then call several providers: the platform budget stays above
// the per-call timeout so a slow provider is reported, not silently truncated.
export const maxDuration = 60;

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

  let body;
  try {
    body = await readJsonBody(request, { maxBytes: 16 * 1024 });
  } catch (error) {
    if (error instanceof HttpError) {
      return jsonError("Corps de requête invalide.", error.status, requestId, error.code);
    }
    return jsonError("Corps de requête invalide.", 400, requestId, "INVALID_JSON");
  }

  const { status, payload } = await handleRun({ body, env: process.env });
  if (status !== 200) {
    return jsonError("Exécution refusée.", status, requestId, payload.code);
  }
  const response = jsonOk(payload);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
