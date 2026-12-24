import { timingSafeEqual } from "node:crypto";

const MIN_ADMIN_TOKEN_LENGTH = 16;

export function safeTokenEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string") return false;
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  if (a.length !== b.length || a.length === 0) return false;
  return timingSafeEqual(a, b);
}

export function getLeadsAdminConfig(env = process.env) {
  const token = (env.LEADS_ADMIN_TOKEN || env.ADMIN_API_TOKEN || "").trim();
  const configured = token.length >= MIN_ADMIN_TOKEN_LENGTH;
  return {
    token: configured ? token : "",
    configured,
    minLength: MIN_ADMIN_TOKEN_LENGTH,
  };
}

export function extractBearerToken(request) {
  const header = request?.headers?.get?.("authorization") || "";
  if (!header.startsWith("Bearer ")) return "";
  return header.slice(7).trim();
}

export function authenticateLeadsAdmin(request, env = process.env) {
  const config = getLeadsAdminConfig(env);
  if (!config.configured) {
    return {
      ok: false,
      status: 503,
      code: "LEADS_ADMIN_NOT_CONFIGURED",
      message: "L'accès administration des leads n'est pas configuré.",
    };
  }
  const supplied = extractBearerToken(request);
  if (!supplied || !safeTokenEqual(supplied, config.token)) {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHORIZED",
      message: "Authentification requise.",
    };
  }
  return { ok: true, status: 200, code: "OK", message: "" };
}
