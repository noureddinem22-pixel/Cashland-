import { timingSafeEqual } from "node:crypto";

export function safeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string") return false;
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function isAuthorizedInternalRequest(request, env = process.env) {
  const expected = env.AI_CORE_INTERNAL_TOKEN;
  const header = request.headers.get("authorization") || "";
  const supplied = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!expected || !supplied) return false;
  return safeEqual(supplied, expected);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value) {
  return typeof value === "string" && UUID.test(value);
}

export function validTenantId(value) {
  return isUuid(value);
}

export function validActorSubject(value) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 255;
}
