// QStash request signature verification (Upstash-Signature).
//
// QStash signs every delivery with a compact JWS (HS256) in the
// `Upstash-Signature` header. Trusting that header without verifying it would let
// anyone replay a cron with a forged body, so this module implements the four
// steps from Upstash's manual verification guide:
//   1. split the JWT into header / payload / signature,
//   2. recompute HMAC-SHA256 over `header.payload` with the signing key,
//   3. check `iss`, `sub`, `nbf` and `exp`,
//   4. hash the RAW body and compare it with the `body` claim.
//
// The current key is tried first, then the next key, so a key rotation does not
// drop deliveries. Pure apart from node:crypto: no network, and no key is ever
// echoed in a result.

import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const QSTASH_ISSUER = "Upstash";

export const QSTASH_ERRORS = Object.freeze({
  NOT_CONFIGURED: "QSTASH_NOT_CONFIGURED",
  MISSING: "QSTASH_SIGNATURE_MISSING",
  MALFORMED: "QSTASH_MALFORMED",
  BAD_SIGNATURE: "QSTASH_BAD_SIGNATURE",
  BAD_ISSUER: "QSTASH_BAD_ISSUER",
  EXPIRED: "QSTASH_EXPIRED",
  NOT_YET_VALID: "QSTASH_NOT_YET_VALID",
  WRONG_DESTINATION: "QSTASH_WRONG_DESTINATION",
  BODY_MISMATCH: "QSTASH_BODY_MISMATCH",
});

export function getQstashConfig(env = process.env) {
  const current = String(env.QSTASH_CURRENT_SIGNING_KEY || "").trim();
  const next = String(env.QSTASH_NEXT_SIGNING_KEY || "").trim();
  return {
    current,
    next,
    destination: String(env.QSTASH_DESTINATION_URL || "").trim(),
    configured: Boolean(current || next),
  };
}

function base64urlToBuffer(value) {
  return Buffer.from(String(value).replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function normalizeUrl(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  try {
    const url = new URL(text);
    return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
  } catch {
    return text.replace(/\/+$/, "");
  }
}

export function bodyDigest(body) {
  return createHash("sha256").update(body).digest("base64url");
}

function signWith(key, signingInput) {
  return createHmac("sha256", key).update(signingInput).digest("base64url");
}

export function verifyQstashSignature({
  signature,
  body = "",
  url = "",
  env = process.env,
  now = Date.now(),
} = {}) {
  const config = getQstashConfig(env);
  if (!config.configured) {
    return { ok: false, code: QSTASH_ERRORS.NOT_CONFIGURED };
  }

  const token = String(signature || "").trim();
  if (!token) return { ok: false, code: QSTASH_ERRORS.MISSING };

  const parts = token.split(".");
  if (parts.length !== 3) return { ok: false, code: QSTASH_ERRORS.MALFORMED };
  const [headerPart, payloadPart, signaturePart] = parts;

  let header;
  let claims;
  try {
    header = JSON.parse(base64urlToBuffer(headerPart).toString("utf8"));
    claims = JSON.parse(base64urlToBuffer(payloadPart).toString("utf8"));
  } catch {
    return { ok: false, code: QSTASH_ERRORS.MALFORMED };
  }
  if (!header || typeof header !== "object" || !claims || typeof claims !== "object") {
    return { ok: false, code: QSTASH_ERRORS.MALFORMED };
  }
  if (header.alg !== "HS256") return { ok: false, code: QSTASH_ERRORS.MALFORMED };

  const signingInput = `${headerPart}.${payloadPart}`;
  const signatureOk = [config.current, config.next]
    .filter(Boolean)
    .some((key) => safeEqual(signWith(key, signingInput), signaturePart));
  if (!signatureOk) return { ok: false, code: QSTASH_ERRORS.BAD_SIGNATURE };

  if (claims.iss !== QSTASH_ISSUER) return { ok: false, code: QSTASH_ERRORS.BAD_ISSUER };

  const nowSeconds = Math.floor(now / 1000);
  if (typeof claims.exp === "number" && nowSeconds > claims.exp) {
    return { ok: false, code: QSTASH_ERRORS.EXPIRED };
  }
  if (typeof claims.nbf === "number" && nowSeconds < claims.nbf) {
    return { ok: false, code: QSTASH_ERRORS.NOT_YET_VALID };
  }

  // `sub` is the destination that was published to, not the URL after a redirect.
  const expectedDestination = normalizeUrl(config.destination || url);
  if (expectedDestination && normalizeUrl(claims.sub) !== expectedDestination) {
    return { ok: false, code: QSTASH_ERRORS.WRONG_DESTINATION };
  }

  if (typeof claims.body === "string" && claims.body.length > 0) {
    if (!safeEqual(bodyDigest(body), claims.body)) {
      return { ok: false, code: QSTASH_ERRORS.BODY_MISMATCH };
    }
  }

  return {
    ok: true,
    code: null,
    claims: { jti: claims.jti || null, exp: claims.exp || null, sub: claims.sub || null },
  };
}
