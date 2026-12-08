import { buildUpstreamMessage, isValidHistory } from "../../../lib/chat-history.mjs";
import { createRateLimiter } from "../../../lib/rate-limit.mjs";

export const runtime = "nodejs";
export const maxDuration = 30;

const WORKER =
  process.env.DAHKA_WORKER_URL || "https://dahka-chatbot-ai-live.noureddinem22.workers.dev";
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
    const upstream = await fetch(`${WORKER}/api/chat`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
        origin: WORKER
      },
      body: JSON.stringify({ message }),
      cache: "no-store",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)
    });
    const data = await upstream.json().catch(() => ({}));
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
