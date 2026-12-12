import { randomUUID } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WORKER = "https://dahka-chatbot-ai-live.noureddinem22.workers.dev";
const MAX_MESSAGES = 20;
const MAX_MESSAGE_LENGTH = 4000;
const MAX_FORWARD_LENGTH = 1100;
const MAX_BODY_BYTES = 32 * 1024;

async function readJsonWithLimit(request) {
  const declaredLength = request.headers.get("content-length");
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > MAX_BODY_BYTES) {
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
      if (total > MAX_BODY_BYTES) {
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

function jsonError(message, status, requestId, code) {
  return Response.json(
    { error: message, code, requestId },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request) {
  const requestId = randomUUID();

  let body;
  try {
    body = await readJsonWithLimit(request);
  } catch (error) {
    if (error?.code === "REQUEST_TOO_LARGE") {
      return jsonError("Corps de requête trop volumineux.", 413, requestId, "REQUEST_TOO_LARGE");
    }
    return jsonError("Corps JSON invalide.", 400, requestId, "INVALID_JSON");
  }

  const messages = body?.messages;
  const valid =
    Array.isArray(messages) &&
    messages.length >= 1 &&
    messages.length <= MAX_MESSAGES &&
    messages.every(
      (message) =>
        message &&
        ["user", "assistant"].includes(message.role) &&
        typeof message.content === "string" &&
        message.content.trim().length > 0 &&
        message.content.length <= MAX_MESSAGE_LENGTH
    );

  if (!valid) {
    return jsonError(
      "Historique de conversation invalide.",
      400,
      requestId,
      "INVALID_CONVERSATION"
    );
  }

  const recent = messages
    .slice(-8)
    .map(
      (message) =>
        (message.role === "user" ? "Utilisateur" : "DAHKA") +
        ": " +
        message.content
    )
    .join("\n");
  const message =
    recent.length > MAX_FORWARD_LENGTH
      ? recent.slice(-MAX_FORWARD_LENGTH)
      : recent;

  try {
    // Vercel overwrites x-forwarded-for with the verified client IP.
    // Forward it as cf-connecting-ip so Cloudflare rate-limits each visitor,
    // rather than treating every server-side request as the Vercel egress IP.
    const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const upstreamHeaders = {
      "content-type": "application/json",
      "origin": WORKER,
      "x-request-id": requestId,
    };
    if (clientIp) upstreamHeaders["cf-connecting-ip"] = clientIp;

    const upstream = await fetch(WORKER + "/api/chat", {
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

    return Response.json(
      { reply: data.reply, requestId },
      { headers: { "Cache-Control": "no-store" } }
    );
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
