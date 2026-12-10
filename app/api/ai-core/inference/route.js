import { timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_WORKER = "https://dahka-chatbot-ai-live.noureddinem22.workers.dev";
const MAX_MESSAGES = 12;
const MAX_CONTENT = 4000;

function safeEqual(left, right) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function validMessages(messages) {
  return Array.isArray(messages) &&
    messages.length > 0 &&
    messages.length <= MAX_MESSAGES &&
    messages.every((item) =>
      item && ["user", "assistant"].includes(item.role) &&
      typeof item.content === "string" &&
      item.content.trim().length > 0 &&
      item.content.length <= MAX_CONTENT
    );
}

export async function POST(request) {
  const configuredToken = process.env.AI_CORE_INTERNAL_TOKEN;
  if (!configuredToken) {
    return Response.json(
      { status: "blocked", code: "AI_CORE_AUTH_NOT_CONFIGURED" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const authorization = request.headers.get("authorization") || "";
  const suppliedToken = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!suppliedToken || !safeEqual(suppliedToken, configuredToken)) {
    return Response.json(
      { status: "error", code: "UNAUTHORIZED" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (process.env.AI_CORE_INFERENCE_ENABLED !== "true") {
    return Response.json(
      { status: "blocked", code: "AI_CORE_INFERENCE_DISABLED" },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { status: "error", code: "INVALID_JSON" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (!validMessages(body?.messages)) {
    return Response.json(
      { status: "error", code: "INVALID_MESSAGES" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const message = body.messages.slice(-8)
    .map((item) => (item.role === "user" ? "Utilisateur" : "DAHKA") + ": " + item.content)
    .join("\n")
    .slice(-1100);

  const workerUrl = process.env.DAHKA_AI_WORKER_URL || DEFAULT_WORKER;
  let endpoint;
  try {
    endpoint = new URL("/api/chat", workerUrl);
    if (endpoint.protocol !== "https:") throw new Error("HTTPS required");
  } catch {
    return Response.json(
      { status: "error", code: "INVALID_PROVIDER_URL" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message }),
      cache: "no-store",
      signal: AbortSignal.timeout(25000)
    });
    const data = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      return Response.json(
        { status: "error", provider: "cloudflare-worker", code: "UPSTREAM_ERROR", upstreamStatus: upstream.status },
        { status: upstream.status === 429 ? 429 : 502, headers: { "Cache-Control": "no-store" } }
      );
    }
    if (typeof data.reply !== "string" || !data.reply.trim()) {
      return Response.json(
        { status: "error", provider: "cloudflare-worker", code: "INVALID_PROVIDER_RESPONSE" },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    return Response.json({
      status: "ok",
      provider: "cloudflare-worker",
      degraded: data.degraded === true || data.mode === "local",
      reply: data.reply,
      requestId: typeof data.requestId === "string" ? data.requestId : null
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json(
      { status: "error", provider: "cloudflare-worker", code: "PROVIDER_UNAVAILABLE" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
