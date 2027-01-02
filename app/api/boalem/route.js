import { randomUUID } from "node:crypto";
import { getWorkerConfig } from "../../../lib/config.js";
import { jsonError, jsonOk, readJsonBody } from "../../../lib/http.js";
import { isSameOrigin } from "../../../lib/origin.js";
import {
  isMode,
  isProverb,
  isWilaya,
  normalizeHumor,
  normalizePersona,
  normalizeScript,
} from "../../../lib/boalem/content.js";
import { composeUpstreamMessage } from "../../../lib/boalem/prompt.js";
import { answerLocally } from "../../../lib/boalem/engine.js";
import { looksDegenerate } from "../../../lib/boalem/quality.js";
import { checkDailyLimit } from "../../../lib/boalem/limit.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MAX_BODY_BYTES = 32 * 1024;
const MAX_MESSAGE_LENGTH = 1600;
const MAX_HISTORY = 10;
const MAX_HISTORY_MESSAGE = 4000;
const UPSTREAM_TIMEOUT_MS = 22000;

function invalid(requestId, fields) {
  return jsonError(
    "Requête BOALEM invalide.",
    400,
    requestId,
    "BOALEM_INVALID_INPUT",
    { fields },
  );
}

function validate(body) {
  const fields = [];
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message) fields.push("message");
  else if (message.length > MAX_MESSAGE_LENGTH) fields.push("message");

  const history = Array.isArray(body?.history) ? body.history : [];
  if (history.length > MAX_HISTORY) fields.push("history");
  const cleanHistory = [];
  for (const turn of history) {
    if (
      !turn ||
      !["user", "assistant"].includes(turn.role) ||
      typeof turn.content !== "string" ||
      !turn.content.trim() ||
      turn.content.length > MAX_HISTORY_MESSAGE
    ) {
      fields.push("history");
      break;
    }
    cleanHistory.push({ role: turn.role, content: turn.content });
  }

  const mode = isMode(body?.mode) ? body.mode : "chat";
  const script = normalizeScript(body?.script);
  const humor = normalizeHumor(body?.humor);
  const persona = normalizePersona(body?.persona);
  const wilaya = typeof body?.wilaya === "string" && isWilaya(body.wilaya) ? body.wilaya : "";
  const proverb =
    typeof body?.proverb === "string" && isProverb(body.proverb) ? body.proverb : "";
  const local = typeof body?.local === "string" ? body.local.trim().slice(0, 220) : "";

  return {
    ok: fields.length === 0,
    fields,
    input: {
      message,
      history: cleanHistory,
      mode,
      script,
      humor,
      persona,
      wilaya,
      proverb,
      local,
    },
  };
}

async function askModel(input, requestId, clientIp) {
  const worker = getWorkerConfig();
  if (worker.missingPreviewWorker) return null;
  const headers = {
    "content-type": "application/json",
    origin: worker.url,
    "x-request-id": requestId,
  };
  // Forwarded so the Worker rate-limits per visitor instead of per egress IP.
  if (clientIp) headers["x-forwarded-for"] = clientIp;
  try {
    const response = await fetch(`${worker.url}/api/chat`, {
      method: "POST",
      headers,
      body: JSON.stringify({ message: composeUpstreamMessage(input) }),
      cache: "no-store",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) return null;
    const reply = typeof data?.reply === "string" ? data.reply.trim() : "";
    if (!reply) return null;
    return {
      reply,
      model: typeof data?.model === "string" ? data.model : null,
    };
  } catch {
    return null;
  }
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
    body = await readJsonBody(request, { maxBytes: MAX_BODY_BYTES });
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

  const { ok, fields, input } = validate(body);
  if (!ok) return invalid(requestId, fields);

  const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const limit = await checkDailyLimit({ ip: clientIp });
  const limitHeaders = limit.degraded ? { "X-RateLimit-Degraded": "true" } : {};
  if (!limit.allowed) {
    return jsonError(
      "Plafond quotidien atteint pour BOALEM. Réessayez après minuit UTC.",
      429,
      requestId,
      "BOALEM_DAILY_LIMIT",
      { limit: limit.limit, resetAt: limit.resetAt, remaining: limit.remaining },
    );
  }

  let live = await askModel(input, requestId, clientIp);
  // Un petit modèle peut boucler : une seconde chance, puis le moteur local.
  if (live && looksDegenerate(live.reply)) {
    live = await askModel(input, requestId, clientIp);
    if (live && looksDegenerate(live.reply)) live = null;
  }
  if (live) {
    return jsonOk(
      {
        reply: live.reply,
        engine: "boalem-live",
        model: live.model,
        degraded: false,
        mode: input.mode,
        requestId,
      },
      { "X-Engine": "boalem-live", ...limitHeaders },
    );
  }

  const local = answerLocally(input);
  return jsonOk(
    { ...local, requestId },
    {
      "X-Engine": "boalem-rules",
      "X-Engine-Fallback": "boalem-rules",
      ...limitHeaders,
    },
  );
}
