import { randomUUID } from "node:crypto";
import {
  forwardAnalyticsEvent,
  sanitizeEvent,
  sanitizePath,
} from "../../../lib/analytics.js";
import { incrementFunnelCounter, isRevenueFunnelEvent } from "../../../lib/funnel.js";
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

  const path = sanitizePath(body?.path);

  // Two independent sinks: the webhook and the aggregated daily counter, so the
  // revenue funnel is measured instead of guessed. Both are best effort and
  // neither can turn a visit into an error.
  const [result, stored] = await Promise.all([
    forwardAnalyticsEvent({ name: event.name, props: event.props, path }),
    isRevenueFunnelEvent(event.name)
      ? incrementFunnelCounter(event.name)
      : Promise.resolve({ recorded: false, reason: "not_a_revenue_event" }),
  ]);

  return jsonOk(
    { recorded: result.recorded, stored: stored.recorded === true },
    { "X-Request-Id": requestId },
  );
}
