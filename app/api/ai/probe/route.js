import { randomUUID } from "node:crypto";
import { HttpError, jsonError, jsonOk, readJsonBody } from "../../../../lib/http.js";
import { isSameOrigin } from "../../../../lib/origin.js";
import { handleProbe } from "../../../../lib/ai/handler.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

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
    body = await readJsonBody(request, { maxBytes: 4 * 1024 });
  } catch (error) {
    if (error instanceof HttpError) {
      return jsonError("Corps de requête invalide.", error.status, requestId, error.code);
    }
    return jsonError("Corps de requête invalide.", 400, requestId, "INVALID_JSON");
  }

  const { status, payload } = await handleProbe({ body, env: process.env });
  if (status !== 200) {
    return jsonError("Fournisseur inconnu.", status, requestId, payload.code);
  }
  return jsonOk(payload);
}
