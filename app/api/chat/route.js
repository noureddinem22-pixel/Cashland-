import { randomUUID } from "node:crypto";
import { LIMITS, WORKER_URL } from "../../../lib/config.js";
import { getBillingConfig } from "../../../lib/billing/config.js";
import { getEntitlement } from "../../../lib/billing/entitlement.js";
import {
  consumeQuota,
  nextUtcMidnight,
  quotaCookie,
  readQuota,
} from "../../../lib/billing/quota.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

async function readJsonWithLimit(request) {
  const declaredLength = request.headers.get("content-length");
  if (
    declaredLength &&
    /^\d+$/.test(declaredLength) &&
    Number(declaredLength) > LIMITS.maxBodyBytes
  ) {
    const error = new Error("REQUEST_TOO_LARGE");
    error.code = "REQUEST_TOO_LARGE";
    throw error;
  }

  if (!request.body) throw new SyntaxError("Missing request body");
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > LIMITS.maxBodyBytes) {
        await reader.cancel();
        const error = new Error("REQUEST_TOO_LARGE");
        error.code = "REQUEST_TOO_LARGE";
        throw error;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

function jsonError(message, status, requestId, code, extra = {}) {
  return Response.json(
    { error: message, code, requestId, ...extra },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

function isSameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const host =
      request.headers.get("x-forwarded-host") || request.headers.get("host");
    return !host || new URL(origin).host === host;
  } catch {
    return false;
  }
}

function tail(text, max) {
  if (text.length <= max) return text;
  let start = text.length - max;
  const unit = text.charCodeAt(start);
  if (unit >= 0xdc00 && unit <= 0xdfff) start += 1;
  return text.slice(start);
}

export async function POST(request) {
  const requestId = randomUUID();

  if (!isSameOrigin(request)) {
    return jsonError(
      "Origine de la requête non autorisée.",
      403,
      requestId,
      "CROSS_ORIGIN_FORBIDDEN"
    );
  }

  const contentType = request.headers.get("content-type");
  if (contentType && !contentType.includes("application/json")) {
    return jsonError(
      "Type de contenu non pris en charge.",
      415,
      requestId,
      "UNSUPPORTED_MEDIA_TYPE"
    );
  }

  let body;
  try {
    body = await readJsonWithLimit(request);
  } catch (error) {
    if (error?.code === "REQUEST_TOO_LARGE") {
      return jsonError(
        "Corps de requête trop volumineux.",
        413,
        requestId,
        "REQUEST_TOO_LARGE"
      );
    }
    return jsonError("Corps JSON invalide.", 400, requestId, "INVALID_JSON");
  }

  const messages = body?.messages;
  const valid =
    Array.isArray(messages) &&
    messages.length >= 1 &&
    messages.length <= LIMITS.maxMessages &&
    messages.every(
      (message) =>
        message &&
        ["user", "assistant"].includes(message.role) &&
        typeof message.content === "string" &&
        message.content.trim().length > 0 &&
        message.content.length <= LIMITS.maxMessageLength
    );

  if (!valid) {
    return jsonError(
      "Historique de conversation invalide.",
      400,
      requestId,
      "INVALID_CONVERSATION"
    );
  }

  const billing = getBillingConfig();
  let quota = null;
  if (billing.enforcement) {
    const entitlement = getEntitlement(request, billing.entitlementSecret);
    if (!entitlement) {
      const result = consumeQuota(
        readQuota(request, billing.entitlementSecret),
        billing.freeDailyMessages
      );
      if (!result.allowed) {
        return jsonError(
          "Quota quotidien atteint. Passez à Pro pour continuer.",
          429,
          requestId,
          "QUOTA_EXCEEDED",
          {
            limit: billing.freeDailyMessages,
            resetAt: new Date(nextUtcMidnight()).toISOString(),
          }
        );
      }
      quota = { day: result.day, count: result.count };
    }
  }

  const recent = messages
    .slice(-LIMITS.historyWindow)
    .map(
      (message) =>
        (message.role === "user" ? "Utilisateur" : "DAHKA") +
        ": " +
        message.content
    )
    .join("\n");
  const message = tail(recent, LIMITS.maxForwardLength);

  // Vercel overwrites x-forwarded-for with the verified client IP. Forward it so
  // the worker can rate-limit per visitor instead of one shared egress IP.
  // Do NOT send cf-connecting-ip: Cloudflare rejects client-set values (403).
  const clientIp = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  const upstreamHeaders = {
    "content-type": "application/json",
    origin: WORKER_URL,
    "x-request-id": requestId,
  };
  if (clientIp) upstreamHeaders["x-forwarded-for"] = clientIp;

  try {
    const upstream = await fetch(WORKER_URL + "/api/chat", {
      method: "POST",
      headers: upstreamHeaders,
      body: JSON.stringify({ message }),
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    });

    const data = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      if (upstream.status === 429) {
        return jsonError(
          "Limite temporaire atteinte. Réessayez dans quelques instants.",
          429,
          requestId,
          "UPSTREAM_RATE_LIMIT"
        );
      }

      return jsonError(
        "Le moteur IA est temporairement indisponible.",
        503,
        requestId,
        "UPSTREAM_UNAVAILABLE"
      );
    }

    if (typeof data.reply !== "string" || !data.reply.trim()) {
      return jsonError(
        "Le moteur IA a renvoyé une réponse invalide.",
        502,
        requestId,
        "INVALID_UPSTREAM_RESPONSE"
      );
    }

    const headers = new Headers({ "Cache-Control": "no-store" });
    if (quota) {
      headers.append(
        "Set-Cookie",
        quotaCookie(quota.day, quota.count, billing.entitlementSecret)
      );
    }
    return Response.json({ reply: data.reply, requestId }, { headers });
  } catch (error) {
    const timedOut =
      error?.name === "TimeoutError" || error?.name === "AbortError";

    return jsonError(
      timedOut
        ? "Le moteur IA met trop de temps à répondre. Réessayez."
        : "Le moteur IA est momentanément inaccessible.",
      timedOut ? 504 : 503,
      requestId,
      timedOut ? "UPSTREAM_TIMEOUT" : "UPSTREAM_NETWORK_ERROR"
    );
  }
}
