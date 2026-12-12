import { createHmac, timingSafeEqual } from "node:crypto";

const VERSION = 1;
const PREFIX = "DAHKA-";

function sign(body, secret) {
  return createHmac("sha256", secret).update(body).digest("base64url");
}

export function signLicense({ subscriptionId }, secret) {
  if (typeof secret !== "string" || secret.length < 32) {
    throw new Error("LICENSE_SECRET_TOO_SHORT");
  }
  if (typeof subscriptionId !== "string" || !subscriptionId) {
    throw new Error("MISSING_SUBSCRIPTION");
  }
  const body = Buffer.from(
    JSON.stringify({ v: VERSION, s: subscriptionId })
  ).toString("base64url");
  return `${PREFIX}${body}.${sign(body, secret)}`;
}

export function verifyLicense(token, secret) {
  if (
    typeof token !== "string" ||
    !token.startsWith(PREFIX) ||
    typeof secret !== "string" ||
    secret.length < 32
  ) {
    return null;
  }

  const raw = token.slice(PREFIX.length);
  const dot = raw.lastIndexOf(".");
  if (dot <= 0 || dot === raw.length - 1) return null;

  const body = raw.slice(0, dot);
  const provided = Buffer.from(raw.slice(dot + 1));
  const expected = Buffer.from(sign(body, secret));
  if (
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  ) {
    return null;
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!payload || payload.v !== VERSION) return null;
  if (typeof payload.s !== "string" || !payload.s) return null;
  return { subscriptionId: payload.s };
}
