import { timingSafeEqual } from "node:crypto";

// Access control for the AI control center.
//
// Why it exists: /api/ai/providers reveals which providers hold a credential,
// /api/ai/probe sends a real request using the server's key (burning the
// provider's rate limit), and /api/ai/plan discloses routing choices. All three
// are operations data, none of them is public.
//
// Fail closed: with no token configured the endpoints answer 503 rather than
// serving the inventory to anyone who finds the URL.

const MIN_TOKEN_LENGTH = 16;

export const AI_AUTH_CODES = Object.freeze({
  notConfigured: "AI_CONTROL_NOT_CONFIGURED",
  unauthorized: "UNAUTHORIZED",
});

export function getAiControlConfig(env = process.env) {
  const raw = (env.AI_CONTROL_TOKEN || env.ADMIN_API_TOKEN || "").trim();
  const configured = raw.length >= MIN_TOKEN_LENGTH;
  return { configured, minLength: MIN_TOKEN_LENGTH };
}

function safeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string") return false;
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  if (a.length !== b.length || a.length === 0) return false;
  return timingSafeEqual(a, b);
}

function bearerFrom(request) {
  const header = request?.headers?.get?.("authorization") || "";
  if (!header.startsWith("Bearer ")) return "";
  return header.slice(7).trim();
}

export function authenticateAiControl(request, env = process.env) {
  const raw = (env.AI_CONTROL_TOKEN || env.ADMIN_API_TOKEN || "").trim();
  if (raw.length < MIN_TOKEN_LENGTH) {
    return {
      ok: false,
      status: 503,
      code: AI_AUTH_CODES.notConfigured,
    };
  }
  const supplied = bearerFrom(request);
  if (!supplied || !safeEqual(supplied, raw)) {
    return {
      ok: false,
      status: 401,
      code: AI_AUTH_CODES.unauthorized,
    };
  }
  return { ok: true, status: 200, code: "OK" };
}

/**
 * Whether the console can be opened at all, decided server-side so the page can
 * render a "disabled" notice instead of an empty dashboard that looks broken.
 * This exposes no secret: it only says whether a token exists.
 */
export function isAiControlEnabled(env = process.env) {
  return getAiControlConfig(env).configured;
}
