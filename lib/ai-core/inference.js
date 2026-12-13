import { safeEqual } from "./auth.js";
import { resolveAiCoreWorkerUrl } from "./worker-target.mjs";
import { MAX_FORWARD_CHARS, validMessages } from "./validation.js";

function jsonError(code, status) {
  return Response.json(
    { status: "error", code },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function handleInference(request, { env = process.env, fetchImpl } = {}) {
  const doFetch = fetchImpl || ((...args) => globalThis.fetch(...args));

  const configuredToken = env.AI_CORE_INTERNAL_TOKEN;
  if (!configuredToken) {
    return Response.json(
      { status: "blocked", code: "AI_CORE_AUTH_NOT_CONFIGURED" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const authorization = request.headers.get("authorization") || "";
  const suppliedToken = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!suppliedToken || !safeEqual(suppliedToken, configuredToken)) {
    return jsonError("UNAUTHORIZED", 401);
  }

  if (env.AI_CORE_INFERENCE_ENABLED !== "true") {
    return Response.json(
      { status: "blocked", code: "AI_CORE_INFERENCE_DISABLED" },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError("INVALID_JSON", 400);
  }

  if (!validMessages(body?.messages)) {
    return jsonError("INVALID_MESSAGES", 400);
  }

  const workerUrl = resolveAiCoreWorkerUrl(env);
  if (!workerUrl) {
    return Response.json(
      { status: "blocked", code: "PREVIEW_WORKER_NOT_CONFIGURED" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const message = body.messages
    .slice(-8)
    .map((item) => (item.role === "user" ? "Utilisateur" : "DAHKA") + ": " + item.content)
    .join("\n")
    .slice(-MAX_FORWARD_CHARS);

  const endpoint = new URL("/api/chat", workerUrl);
  try {
    const upstream = await doFetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message }),
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    });
    const data = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      return Response.json(
        {
          status: "error",
          provider: "cloudflare-worker",
          code: "UPSTREAM_ERROR",
          upstreamStatus: upstream.status,
        },
        {
          status: upstream.status === 429 ? 429 : 502,
          headers: { "Cache-Control": "no-store" },
        },
      );
    }
    if (typeof data.reply !== "string" || !data.reply.trim()) {
      return jsonError("INVALID_PROVIDER_RESPONSE", 502);
    }

    return Response.json(
      {
        status: "ok",
        provider: "cloudflare-worker",
        degraded: data.degraded === true || data.mode === "local",
        reply: data.reply,
        requestId: typeof data.requestId === "string" ? data.requestId : null,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      {
        status: "error",
        provider: "cloudflare-worker",
        code: "PROVIDER_UNAVAILABLE",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
