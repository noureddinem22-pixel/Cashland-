export const ATTRIBUTION_COOKIE = "dahka_attribution";
export const ATTRIBUTION_MAX_AGE = 60 * 60 * 24 * 30;

export const ATTRIBUTION_KEYS = Object.freeze([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "ref",
]);

const SAFE_VALUE = /^[a-zA-Z0-9._~-]{1,80}$/;

export function sanitizeAttribution(input) {
  const source = input && typeof input === "object" ? input : {};
  const clean = {};
  for (const key of ATTRIBUTION_KEYS) {
    const raw = typeof source[key] === "string" ? source[key].trim() : "";
    if (raw && SAFE_VALUE.test(raw)) clean[key] = raw;
  }
  return clean;
}

export function parseAttributionCookie(value) {
  if (!value) return {};
  try {
    return sanitizeAttribution(JSON.parse(decodeURIComponent(value)));
  } catch {
    return {};
  }
}

export function attributionCookie(
  attribution,
  { secure = false, maxAge = ATTRIBUTION_MAX_AGE } = {},
) {
  const clean = sanitizeAttribution(attribution);
  if (Object.keys(clean).length === 0) return "";
  const parts = [
    `${ATTRIBUTION_COOKIE}=${encodeURIComponent(JSON.stringify(clean))}`,
    "Path=/",
    `Max-Age=${maxAge}`,
    "SameSite=Lax",
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function readAttributionCookie(cookieHeader) {
  const prefix = `${ATTRIBUTION_COOKIE}=`;
  const entry = String(cookieHeader || "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  if (!entry) return {};
  return parseAttributionCookie(entry.slice(prefix.length));
}
