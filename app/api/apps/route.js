import { randomUUID } from "node:crypto";
import { getAccountsPool } from "../../../lib/accounts/db.js";
import { createApiGate } from "../../../lib/api-products/gate.js";
import { jsonError, jsonOk, readJsonBody } from "../../../lib/http.js";
import { extractApiKey } from "../../../lib/identity/tokens.js";
import { isSameOrigin } from "../../../lib/origin.js";
import { getApp, listApps } from "../../../lib/apps/registry.js";
import { getAppStatus } from "../../../lib/apps/status.js";
import { runApp } from "../../../lib/apps/run.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 10;

export async function GET() {
  return jsonOk({
    apps: listApps().map((app) => ({
      slug: app.slug,
      key: app.key,
      category: app.category,
      action: app.action,
      status: getAppStatus(app.slug),
    })),
  });
}

export async function POST(request) {
  const requestId = randomUUID();

  // A metered API key switches this endpoint to its paid, server-to-server
  // product. The key is only charged once the request is known to be runnable,
  // so a typo in `app` never costs a customer a call.
  const apiKey = extractApiKey(request);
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

  const slug = typeof body?.app === "string" ? body.app.trim() : "";
  if (!getApp(slug)) {
    return jsonError("Application inconnue.", 404, requestId, "UNKNOWN_APP");
  }

  let headers = { "X-Request-Id": requestId };
  if (apiKey) {
    const gate = createApiGate({ getPool: getAccountsPool });
    const auth = await gate.authorize(request, { productId: "apps" });
    if (!auth.ok) return auth.response;
    headers = { ...auth.headers, "X-Request-Id": requestId };
  }

  try {
    const payload = runApp(slug, body?.input ?? {});
    return jsonOk(payload, headers);
  } catch (error) {
    if (error?.code && error?.status) {
      return jsonError(error.message, error.status, requestId, error.code);
    }
    console.error("app run failed", requestId, {
      app: slug,
      type: error?.name || "Error",
    });
    return jsonError(
      "L'application n'a pas pu s'exécuter.",
      500,
      requestId,
      "APP_FAILED",
    );
  }
}
