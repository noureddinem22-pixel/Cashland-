import { randomUUID } from "node:crypto";
import { jsonError, jsonOk, readJsonBody } from "../../../lib/http.js";
import { isSameOrigin } from "../../../lib/origin.js";
import { diagnose } from "../../../lib/repair/engine.js";
import { REPAIR_LOCALES } from "../../../lib/apps/nexus-repair.js";
import { AppInputError } from "../../../lib/apps/validation.js";
import {
  REPAIR_DEFAULTS,
  REPAIR_DEVICES,
  REPAIR_PRIOR_REPAIRS,
  REPAIR_URGENCIES,
} from "../../../lib/repair/copy.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 10;

const APP_NAME = "nexus-repair-ai";

export async function GET() {
  return jsonOk({
    app: APP_NAME,
    mode: "triage",
    devices: REPAIR_DEVICES,
    priorRepairs: REPAIR_PRIOR_REPAIRS,
    urgencies: REPAIR_URGENCIES,
    locales: REPAIR_LOCALES,
    defaults: REPAIR_DEFAULTS,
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

  try {
    const result = diagnose(body?.input ?? {});
    return jsonOk(
      { app: APP_NAME, result },
      { "X-Request-Id": requestId },
    );
  } catch (error) {
    if (error instanceof AppInputError) {
      return jsonError(
        "Profil d'appareil invalide.",
        400,
        requestId,
        "REPAIR_INVALID_INPUT",
        { detail: error.message },
      );
    }
    console.error("repair triage failed", requestId, {
      type: error?.name || "Error",
    });
    return jsonError(
      "Le triage n'a pas pu s'exécuter.",
      500,
      requestId,
      "REPAIR_FAILED",
    );
  }
}
