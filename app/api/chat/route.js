import { buildUpstreamMessage, isValidHistory } from "../../../lib/chat-history.mjs";
import { createRateLimiter } from "../../../lib/rate-limit.mjs";
import { requestChat, resolveChatProvider } from "../../../lib/ai-provider.mjs";
import { localReply } from "../../../lib/local-assistant.mjs";

export const runtime = "nodejs";
export const maxDuration = 30;

const provider = resolveChatProvider();
const LOCAL_FALLBACK = process.env.DAHKA_LOCAL_FALLBACK !== "0";
const UPSTREAM_TIMEOUT_MS = (() => {
  const value = Number(process.env.DAHKA_UPSTREAM_TIMEOUT_MS);
  return Number.isFinite(value) && value > 0 ? value : 25_000;
})();
const checkRateLimit = createRateLimiter({
  windowMs: 60_000,
  max: 20,
  maxClients: 5_000
});

function clientKey(request) {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  return forwarded.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown";
}

function json(body, status = 200, headers = {}) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...headers
    }
  });
}

function rateHeaders(limit) {
  return {
    "X-RateLimit-Limit": "20",
    "X-RateLimit-Remaining": String(limit.remaining),
    "X-RateLimit-Reset": String(Math.ceil(limit.reset / 1000))
  };
}

export async function POST(request) {
  const requestId = crypto.randomUUID();
  const limit = checkRateLimit(clientKey(request));
  const headers = { ...rateHeaders(limit), "X-Request-Id": requestId };

  if (limit.limited) {
    return json(
      { error: "Trop de requetes. Reessayez dans une minute." },
      429,
      { ...headers, "Retry-After": "60" }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Corps JSON invalide." }, 400, headers);
  }

  if (!isValidHistory(body?.messages)) {
    return json({ error: "Historique de conversation invalide." }, 400, headers);
  }

  const message = buildUpstreamMessage(body.messages);

  try {
    const upstream = await requestChat({ provider, message, timeoutMs: UPSTREAM_TIMEOUT_MS });
    const data = upstream.data || {};
    const upstreamRequestId =
      typeof data.requestId === "string" && data.requestId ? data.requestId : null;

    if (!upstream.ok) {
      console.error(
        "CHAT_UPSTREAM_HTTP",
        requestId,
        upstream.status,
        data.error || "UNKNOWN",
        upstreamRequestId || "NO_UPSTREAM_REQUEST_ID"
      );
      if (LOCAL_FALLBACK && upstream.status >= 500) {
        const local = localReply(message);
        console.warn("CHAT_LOCAL_FALLBACK", requestId, upstream.status, local.intent);
        return json(
          {
            reply: local.reply,
            mode: "local",
            degraded: true,
            intent: local.intent,
            requestId,
            upstreamRequestId
          },
          200,
          headers
        );
      }
      const status = upstream.status === 429 ? 429 : upstream.status === 400 ? 502 : 503;
      return json(
        {
          error: data.message || "Le moteur IA est temporairement indisponible.",
          code: data.error || "UPSTREAM_ERROR",
          requestId,
          upstreamRequestId
        },
        status,
        headers
      );
    }

    if (typeof data.reply !== "string" || data.reply.trim() === "") {
      return json({ error: "Reponse IA invalide." }, 502, headers);
    }
    return json({ reply: data.reply }, 200, headers);
  } catch (error) {
    if (LOCAL_FALLBACK) {
      const local = localReply(message);
      console.warn("CHAT_LOCAL_FALLBACK", requestId, error?.name || "unknown", local.intent);
      return json(
        { reply: local.reply, mode: "local", degraded: true, intent: local.intent, requestId },
        200,
        headers
      );
    }
    if (error?.name === "TimeoutError") {
      return json(
        {
          error: "Le moteur IA n'a pas repondu a temps. Reessayez.",
          code: "UPSTREAM_TIMEOUT",
          requestId
        },
        504,
        headers
      );
    }
    console.error("CHAT_UPSTREAM_ERROR", requestId, error?.name || "unknown");
    return json(
      {
        error: "Le moteur IA n'a pas repondu. Reessayez dans un instant.",
        code: "UPSTREAM_UNREACHABLE",
        requestId
      },
      503,
      headers
    );
  }
}
