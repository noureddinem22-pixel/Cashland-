import { createHmac, timingSafeEqual } from "node:crypto";
import { readCookie, serializeCookie } from "../cookies.js";
import { QUOTA_COOKIE } from "./config.js";

const VERSION = 1;

export function utcDay(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}

export function nextUtcMidnight(now = Date.now()) {
  const date = new Date(now);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1);
}

function sign(body, secret) {
  return createHmac("sha256", secret).update(body).digest("base64url");
}

export function signQuota(payload, secret) {
  if (typeof secret !== "string" || secret.length < 32) {
    throw new Error("QUOTA_SECRET_TOO_SHORT");
  }
  const body = Buffer.from(
    JSON.stringify({ v: VERSION, ...payload })
  ).toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

export function verifyQuota(token, secret) {
  if (
    typeof token !== "string" ||
    typeof secret !== "string" ||
    secret.length < 32
  ) {
    return null;
  }
  const dot = token.lastIndexOf(".");
  if (dot <= 0 || dot === token.length - 1) return null;

  const body = token.slice(0, dot);
  const provided = Buffer.from(token.slice(dot + 1));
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
  if (typeof payload.d !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(payload.d)) {
    return null;
  }
  if (!Number.isInteger(payload.n) || payload.n < 0) return null;
  return payload;
}

export function readQuota(request, secret, now = Date.now()) {
  const token = readCookie(request, QUOTA_COOKIE);
  const payload = token ? verifyQuota(token, secret) : null;
  return payload
    ? { day: payload.d, count: payload.n }
    : { day: utcDay(now), count: 0 };
}

export function consumeQuota(current, limit, now = Date.now()) {
  const day = utcDay(now);
  const count = current && current.day === day ? current.count : 0;
  if (count >= limit) return { allowed: false, day, count };
  return { allowed: true, day, count: count + 1 };
}

export function quotaCookie(day, count, secret, now = Date.now()) {
  const token = signQuota({ d: day, n: count }, secret);
  const seconds = Math.max(
    60,
    Math.ceil((nextUtcMidnight(now) - now) / 1000)
  );
  return serializeCookie(QUOTA_COOKIE, token, { maxAge: seconds });
}
