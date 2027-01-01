import { randomUUID } from "node:crypto";
import { getWorkerConfig, isChatMultilingual, LIMITS } from "../../../lib/config.js";
import { formatForwardedChatMessage, parseChatMode } from "../../../lib/chat-modes.js";
import { resolveReplyLocale } from "../../../lib/i18n/reply-locales.js";
import { chatFallback } from "../../../lib/ai/chat-fallback.js";
import { answerDegraded } from "../../../lib/ai/degraded-engine.js";
import { jsonError, readJsonBody } from "../../../lib/http.js";
import { isSameOrigin } from "../../../lib/origin.js";
import { getBillingConfig } from "../../../lib/billing/config.js";
import { resolveEntitlement } from "../../../lib/billing/manual-session.js";
import {
  consumeQuota,
  nextUtcMidnight,
  quotaCookie,
  readQuota,
} from "../../../lib/billing/quota.js";
import { consumeUsage, refundProDailyUsage } from "../../../lib/billing/usage-store.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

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

  const worker = getWorkerConfig();
  if (worker.missingPreviewWorker) {
    return jsonError(
      "Le Worker de prévisualisation n'est pas configuré.",
      503,
      requestId,
      "PREVIEW_WORKER_NOT_CONFIGURED",
    );
  }

  const mediaType = (request.headers.get("content-type") || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (mediaType && mediaType !== "application/json") {
    return jsonError(
      "Type de contenu non pris en charge.",
      415,
      requestId,
      "UNSUPPORTED_MEDIA_TYPE",
    );
  }

  let body;
  try {
    body = await readJsonBody(request, { maxBytes: LIMITS.maxBodyBytes });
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
        message.content.length <= LIMITS.maxMessageLength,
    );

  if (!valid) {
    return jsonError(
      "Historique de conversation invalide.",
      400,
      requestId,
      "INVALID_CONVERSATION",
    );
  }

  const parsedMode = parseChatMode(body?.mode);
  if (!parsedMode.ok) {
    return jsonError("Mode métier non reconnu.", 400, requestId, "INVALID_CHAT_MODE");
  }
  const mode = parsedMode.mode;

  const billing = getBillingConfig();
  let quota = null;
  let proUsage = null;
  let softQuota = false;
  if (billing.enforcement) {
    const entitlement = resolveEntitlement(request, billing);
    if (!entitlement || entitlement.plan === "free") {
      const result = consumeQuota(
        readQuota(request, billing.quotaSecret),
        billing.freeDailyMessages,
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
          },
        );
      }
      quota = { day: result.day, count: result.count };
    } else {
      // Pro stays tunable through PRO_DAILY_MESSAGES; higher plans use their
      // own limit, and null means the Worker limiter is the only cap.
      const planLimit = entitlement.limits?.dailyMessages;
      const limit =
        entitlement.plan === "pro"
          ? billing.proDailyMessages
          : planLimit === null
            ? null
            : Number.isInteger(planLimit) && planLimit > 0
              ? planLimit
              : billing.proDailyMessages;

      if (limit !== null) {
        const usage = await consumeUsage({
          scope: `plan:${entitlement.plan}:${entitlement.subscriptionId}`,
          limit,
        });
        if (usage.code === "USAGE_STORE_UNAVAILABLE") {
          // A customer who paid must never meet a wall because our counter store
          // is down. The signed per-browser cookie enforces the same plan limit
          // without any backend, and the Worker limiter stays the hard cap. The
          // response says QUOTA_SOFT so the operator knows the cap is per-browser.
          if (limit === null) {
            softQuota = true;
          } else {
            const soft = consumeQuota(readQuota(request, billing.quotaSecret), limit);
            if (!soft.allowed) {
              return jsonError(
                "Plafond quotidien atteint. Réessayez après minuit UTC.",
                429,
                requestId,
                "PRO_QUOTA_EXCEEDED",
                { limit, resetAt: new Date(nextUtcMidnight()).toISOString() },
              );
            }
            quota = { day: soft.day, count: soft.count };
            softQuota = true;
          }
        } else if (!usage.allowed) {
          return jsonError(
            "Plafond quotidien atteint. Réessayez après minuit UTC.",
            429,
            requestId,
            "PRO_QUOTA_EXCEEDED",
            {
              limit,
              resetAt: new Date(nextUtcMidnight()).toISOString(),
            },
          );
        }
        proUsage = {
          plan: entitlement.plan,
          subscriptionId: entitlement.subscriptionId,
          day: usage.day,
        };
      }
    }
  }

  // The page language (set by proxy.js) wins over the interface cookie, so a
  // visitor reading /es gets Spanish answers while the UI stays French.
  const replyLocale = resolveReplyLocale({
    pathLocale: request.headers.get("x-dahka-path-locale"),
    // Raw value: the UI normalizer would collapse es/pt back to fr.
    uiLocale: body?.locale,
  });

  const message = formatForwardedChatMessage(messages, {
    mode,
    locale: replyLocale,
    multilingual: isChatMultilingual(),
    historyWindow: LIMITS.historyWindow,
    maxForwardLength: LIMITS.maxForwardLength,
  });

  // Vercel overwrites x-forwarded-for with the verified client IP. Forward it so
  // the worker can rate-limit per visitor instead of one shared egress IP.
  // Do NOT send cf-connecting-ip: Cloudflare rejects client-set values (403).
  const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const upstreamHeaders = {
    "content-type": "application/json",
    origin: worker.url,
    "x-request-id": requestId,
  };
  if (clientIp) upstreamHeaders["x-forwarded-for"] = clientIp;

  const successResponse = (reply, extraHeaders = {}, payload = {}, options = {}) => {
    const headers = new Headers({ "Cache-Control": "no-store", ...extraHeaders });
    if (softQuota) headers.set("X-Quota-Soft", "1");
    // A reduced-mode answer is not an answer from the model: it must not cost the
    // visitor a paid message, so the quota cookie is left untouched.
    if (quota && options.chargeQuota !== false) {
      headers.append(
        "Set-Cookie",
        quotaCookie(quota.day, quota.count, billing.quotaSecret),
      );
    }
    return Response.json({ reply, requestId, mode, ...payload }, { headers });
  };

  const lastUserMessage =
    [...messages].reverse().find((entry) => entry.role === "user")?.content ?? "";
  const degradedResponse = (provider) => {
    const degraded = answerDegraded({ message: lastUserMessage, locale: replyLocale });
    if (!degraded) return null;
    return successResponse(
      degraded.reply,
      { "X-Engine-Fallback": provider },
      { degraded: true, degradedIntent: degraded.intent },
      { chargeQuota: false },
    );
  };

  try {
    const upstream = await fetch(worker.url + "/api/chat", {
      method: "POST",
      headers: upstreamHeaders,
      body: JSON.stringify(mode === "general" ? { message } : { message, mode }),
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    });

    const data = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      if (upstream.status === 429) {
        if (proUsage)
          await refundProDailyUsage(proUsage.subscriptionId, proUsage.day, {
            plan: proUsage.plan,
          });
        return jsonError(
          "Limite temporaire atteinte. Réessayez dans quelques instants.",
          429,
          requestId,
          "UPSTREAM_RATE_LIMIT",
        );
      }

      const fallback = await chatFallback({
        messages: [...messages.slice(0, -1), { role: "user", content: message }].map(
          (entry) => ({ role: entry.role, content: entry.content }),
        ),
      });
      if (fallback) {
        return successResponse(
          fallback.reply,
          { "X-Engine-Fallback": fallback.provider },
          { degraded: true },
        );
      }

      // No model at all: answer what can be answered without one, in the
      // visitor's language, and say that it is reduced mode.
      const rules = degradedResponse("degraded-rules");
      if (rules) {
        if (proUsage)
          await refundProDailyUsage(proUsage.subscriptionId, proUsage.day, {
            plan: proUsage.plan,
          });
        return rules;
      }

      if (proUsage)
        await refundProDailyUsage(proUsage.subscriptionId, proUsage.day, {
          plan: proUsage.plan,
        });
      return jsonError(
        "Le moteur IA est temporairement indisponible.",
        503,
        requestId,
        "UPSTREAM_UNAVAILABLE",
      );
    }

    if (typeof data.reply !== "string" || !data.reply.trim()) {
      if (proUsage)
        await refundProDailyUsage(proUsage.subscriptionId, proUsage.day, {
          plan: proUsage.plan,
        });
      const rules = degradedResponse("degraded-rules");
      if (rules) return rules;
      return jsonError(
        "Le moteur IA a renvoyé une réponse invalide.",
        502,
        requestId,
        "INVALID_UPSTREAM_RESPONSE",
      );
    }

    return successResponse(data.reply);
  } catch (error) {
    if (proUsage)
      await refundProDailyUsage(proUsage.subscriptionId, proUsage.day, {
        plan: proUsage.plan,
      });
    const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";

    const rules = degradedResponse("degraded-rules");
    if (rules) return rules;

    return jsonError(
      timedOut
        ? "Le moteur IA met trop de temps à répondre. Réessayez."
        : "Le moteur IA est momentanément inaccessible.",
      timedOut ? 504 : 503,
      requestId,
      timedOut ? "UPSTREAM_TIMEOUT" : "UPSTREAM_NETWORK_ERROR",
    );
  }
}
