import { randomUUID } from "node:crypto";
import { jsonError, jsonOk, readJsonBody } from "../../../../lib/http.js";
import { isSameOrigin } from "../../../../lib/origin.js";
import { getApp } from "../../../../lib/apps/registry.js";
import { runApp } from "../../../../lib/apps/run.js";
import {
  MAX_QUESTION_CHARS,
  assistantProviders,
  buildAppAssistantMessage,
} from "../../../../lib/apps/ai.js";
import { GatewayError, completeChat } from "../../../../lib/ai/gateway.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const GATEWAY_STATUS = {
  RATE_LIMITED: 429,
  NO_PROVIDER_CONFIGURED: 503,
};

function mapGatewayError(error) {
  if (error.code === "ALL_PROVIDERS_FAILED") {
    const attempts = Array.isArray(error.details?.attempts)
      ? error.details.attempts
      : [];
    if (
      attempts.length > 0 &&
      attempts.every((attempt) => attempt.code === "RATE_LIMITED")
    ) {
      return { status: 429, code: "RATE_LIMITED" };
    }
  }
  const code =
    error.code === "NO_PROVIDER_CONFIGURED" ? "AI_NOT_CONFIGURED" : error.code;
  return { status: GATEWAY_STATUS[error.code] || 502, code };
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
  const app = getApp(slug);
  if (!app) {
    return jsonError("Application inconnue.", 404, requestId, "UNKNOWN_APP");
  }

  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question || question.length > MAX_QUESTION_CHARS) {
    return jsonError(
      `Posez une question de ${MAX_QUESTION_CHARS} caractères maximum.`,
      400,
      requestId,
      "INVALID_QUESTION",
    );
  }

  let deterministic;
  try {
    deterministic = runApp(slug, body?.input ?? {}).result;
  } catch (error) {
    if (error?.code && error?.status) {
      return jsonError(error.message, error.status, requestId, error.code);
    }
    console.error("app ai run failed", requestId, {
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

  const providers = assistantProviders();
  if (providers.length === 0) {
    return jsonError(
      "Le copilote IA n'est pas configuré.",
      503,
      requestId,
      "AI_NOT_CONFIGURED",
      { deterministic },
    );
  }

  const message = buildAppAssistantMessage({
    app,
    result: deterministic,
    question,
    locale: body?.locale,
  });

  try {
    const result = await completeChat({
      messages: [{ role: "user", content: message }],
      providers,
      timeoutMs: 20000,
      temperature: 0.2,
      maxTokens: 700,
    });
    return jsonOk(
      {
        status: "ok",
        provider: result.provider,
        answer: result.reply,
        deterministic,
        requestId,
      },
      { "X-Request-Id": requestId },
    );
  } catch (error) {
    if (error instanceof GatewayError) {
      const { status, code } = mapGatewayError(error);
      return jsonError(
        "Le copilote IA est indisponible.",
        status,
        requestId,
        code,
      );
    }
    console.error("app ai failed", requestId, {
      app: slug,
      type: error?.name || "Error",
    });
    return jsonError(
      "Le copilote IA est indisponible.",
      503,
      requestId,
      "AI_UNAVAILABLE",
    );
  }
}
