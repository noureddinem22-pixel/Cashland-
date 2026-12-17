import { randomUUID } from "node:crypto";
import { jsonError, readJsonBody } from "../../../../lib/http.js";
import { isSameOrigin } from "../../../../lib/origin.js";
import { getApp } from "../../../../lib/apps/registry.js";
import { runApp } from "../../../../lib/apps/run.js";
import { buildExport } from "../../../../lib/apps/export.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 10;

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
    const input = body?.input ?? {};
    const payload = runApp(slug, input);
    const exported = buildExport({
      app: slug,
      input,
      result: payload.result,
      format: body?.format,
    });
    return new Response(exported.body, {
      status: 200,
      headers: {
        "Content-Type": exported.contentType,
        "Content-Disposition": `attachment; filename="${exported.filename}"`,
        "Cache-Control": "no-store",
        "X-Request-Id": requestId,
      },
    });
  } catch (error) {
    if (error?.code && error?.status) {
      return jsonError(error.message, error.status, requestId, error.code);
    }
    console.error("app export failed", requestId, {
      app: slug,
      type: error?.name || "Error",
    });
    return jsonError(
      "L'application n'a pas pu être exportée.",
      500,
      requestId,
      "APP_EXPORT_FAILED",
    );
  }
}
