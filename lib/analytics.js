const TIMEOUT_MS = 2000;
const MAX_PROPS = 12;
const MAX_STRING = 200;

export const ANALYTICS_EVENTS = Object.freeze(
  new Set([
    "pricing_view",
    "landing_view",
    "catalog_view",
    "app_view",
    "app_run",
    "app_export",
    "product_click",
    "checkout_started",
    "checkout_success",
    "checkout_failed",
    "order_intent",
    "lead_submitted",
    "lead_failed",
    "license_activated",
    "quota_reached",
    "limit_reached",
    "upgrade_clicked",
    "upgrade_nudge_shown",
    "web_vitals",
  ]),
);

const BLOCKED_PROP = /(email|mail|name|phone|message|token|secret|license|key|ip)/i;

export function getAnalyticsConfig(env = process.env) {
  const raw = (env.ANALYTICS_WEBHOOK_URL || "").trim();
  let url = "";
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.hostname === "localhost") {
      url = parsed.toString();
    }
  } catch {
    url = "";
  }
  const token = (env.ANALYTICS_WEBHOOK_TOKEN || "").trim();
  return {
    url,
    token,
    configured: Boolean(url),
    log: env.ANALYTICS_LOG === "true",
  };
}

function cleanValue(value) {
  if (typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") return value.slice(0, MAX_STRING);
  return undefined;
}

export function sanitizeEvent(name, props) {
  const event = String(name || "").trim();
  if (!ANALYTICS_EVENTS.has(event)) return null;
  const safe = {};
  if (props && typeof props === "object" && !Array.isArray(props)) {
    for (const [key, value] of Object.entries(props)) {
      if (Object.keys(safe).length >= MAX_PROPS) break;
      if (!/^[a-z][a-z0-9_]{0,31}$/.test(key) || BLOCKED_PROP.test(key)) continue;
      const cleaned = cleanValue(value);
      if (cleaned !== undefined) safe[key] = cleaned;
    }
  }
  return { name: event, props: safe };
}

export function sanitizePath(value) {
  const path = String(value || "").trim();
  return /^\/[a-zA-Z0-9/_-]{0,120}$/.test(path) ? path : "";
}

export async function forwardAnalyticsEvent({
  name,
  props,
  path,
  env = process.env,
  fetchImpl = globalThis.fetch,
  log = console.info,
} = {}) {
  const event = sanitizeEvent(name, props);
  if (!event) return { recorded: false, reason: "invalid_event" };

  const config = getAnalyticsConfig(env);
  if (!config.configured) {
    if (config.log) {
      log(
        "[analytics]",
        JSON.stringify({
          ...event,
          path: sanitizePath(path),
          ts: new Date().toISOString(),
        }),
      );
    }
    return { recorded: false, reason: "not_configured" };
  }

  const body = {
    ...event,
    path: sanitizePath(path),
    ts: new Date().toISOString(),
  };

  try {
    const response = await fetchImpl(config.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(config.token ? { authorization: `Bearer ${config.token}` } : {}),
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return { recorded: response.ok, reason: response.ok ? undefined : "delivery_failed" };
  } catch {
    return { recorded: false, reason: "delivery_failed" };
  }
}
