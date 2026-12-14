const TIMEOUT_MS = 2000;
const DEFAULT_TTL_SECONDS = 604_800;

export function getEventStoreConfig(env = process.env) {
  const url = (env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
  const token = (env.UPSTASH_REDIS_REST_TOKEN || "").trim();
  return { url, token, configured: Boolean(url && token) };
}

function safeEventId(eventId) {
  return String(eventId).replace(/[^a-zA-Z0-9:_-]/g, "_");
}

function eventKey(eventId) {
  return `dahka:billing:event:${safeEventId(eventId)}`;
}

function ttl(value) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return DEFAULT_TTL_SECONDS;
  return Math.min(2_592_000, Math.max(60, parsed));
}

async function runPipeline(config, commands) {
  const response = await fetch(`${config.url}/pipeline`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${config.token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(commands),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`EVENT_STORE_HTTP_${response.status}`);
  }
  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("EVENT_STORE_INVALID_RESPONSE");
  }
  return data;
}

export async function claimWebhookEvent({
  eventId,
  env = process.env,
  ttlSeconds = DEFAULT_TTL_SECONDS,
} = {}) {
  if (typeof eventId !== "string" || !eventId) {
    throw new Error("MISSING_EVENT_ID");
  }
  const config = getEventStoreConfig(env);
  const key = eventKey(eventId);
  if (!config.configured) {
    return { configured: false, duplicate: false, degraded: true, key };
  }

  try {
    const data = await runPipeline(config, [
      ["SET", key, "1", "NX", "EX", ttl(ttlSeconds)],
    ]);
    const result = data?.[0]?.result;
    return {
      configured: true,
      duplicate: result === null || result === undefined,
      degraded: false,
      key,
    };
  } catch {
    // The route still verifies the signature; a store outage is observable and
    // must not turn a valid Stripe delivery into an infinite retry loop.
    return { configured: true, duplicate: false, degraded: true, key };
  }
}

export async function releaseWebhookEvent({ eventId, env = process.env } = {}) {
  if (typeof eventId !== "string" || !eventId) {
    throw new Error("MISSING_EVENT_ID");
  }
  const config = getEventStoreConfig(env);
  const key = eventKey(eventId);
  if (!config.configured) return { configured: false, released: false, key };

  try {
    await runPipeline(config, [["DEL", key]]);
    return { configured: true, released: true, key };
  } catch {
    return { configured: true, released: false, key };
  }
}
