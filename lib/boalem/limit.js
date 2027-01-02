// Garde-fou du proxy BOALEM : un visiteur ne doit pas pouvoir faire tourner le
// modèle sans fin. Compteur à fenêtre fixe (Redis, sinon PostgreSQL), et
// dégradation ouverte documentée quand aucun backend n'est disponible — le
// limiteur du Worker reste la limite dure.

import { incrementCounter } from "../kv/counters.js";

export const DEFAULT_DAILY_MESSAGES = 40;

export function dailyLimit(env = process.env) {
  const parsed = Number.parseInt(env.BOALEM_DAILY_MESSAGES, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_DAILY_MESSAGES;
}

export function nextUtcMidnight(now = Date.now()) {
  const date = new Date(now);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1);
}

export function dayKey(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}

export async function checkDailyLimit({
  ip,
  now = Date.now(),
  env = process.env,
  increment = incrementCounter,
} = {}) {
  const limit = dailyLimit(env);
  const resetAt = new Date(nextUtcMidnight(now)).toISOString();
  const address = String(ip || "").trim();
  if (!address) {
    return { allowed: true, degraded: true, backend: "unknown-ip", limit, remaining: null, resetAt };
  }
  const counted = await increment({
    key: `boalem:ip:${address}:${dayKey(now)}`,
    ttlSeconds: 24 * 60 * 60,
    env,
    now,
  });
  if (counted.degraded || typeof counted.value !== "number") {
    return {
      allowed: true,
      degraded: true,
      backend: counted.backend || "none",
      limit,
      remaining: null,
      resetAt,
    };
  }
  const used = counted.value;
  return {
    allowed: used <= limit,
    degraded: false,
    backend: counted.backend,
    limit,
    remaining: Math.max(0, limit - used),
    resetAt,
  };
}
