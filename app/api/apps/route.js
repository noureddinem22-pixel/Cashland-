import { randomUUID } from "node:crypto";
import { jsonError, jsonOk, readJsonBody } from "../../../lib/http.js";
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

  try {
    const payload = runApp(slug, body?.input ?? {});
    return jsonOk(payload, { "X-Request-Id": requestId });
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
