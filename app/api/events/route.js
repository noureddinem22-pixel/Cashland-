import { randomUUID } from "node:crypto";
import {
  forwardAnalyticsEvent,
  sanitizeEvent,
  sanitizePath,
} from "../../../lib/analytics.js";
import { jsonError, jsonOk, readJsonBody } from "../../../lib/http.js";
import { isSameOrigin } from "../../../lib/origin.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

  const event = sanitizeEvent(body?.name, body?.props);
  if (!event) {
    return jsonError("Événement inconnu.", 400, requestId, "INVALID_EVENT");
  }

  const result = await forwardAnalyticsEvent({
    name: event.name,
    props: event.props,
    path: sanitizePath(body?.path),
  });

  return jsonOk({ recorded: result.recorded }, { "X-Request-Id": requestId });
}
