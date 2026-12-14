const MAX_PARAM_LENGTH = 120;
const PARAM_KEY = /^[a-z][a-z0-9_]{0,40}$/i;

export function parseAllowedHosts(value) {
  const list = Array.isArray(value) ? value : String(value || "").split(",");
  return list
    .map((entry) =>
      String(entry || "")
        .trim()
        .toLowerCase()
        .replace(/^\.+/, ""),
    )
    .filter(Boolean);
}

export function isHostAllowed(url, allowedHosts = []) {
  if (allowedHosts.length === 0) return true;
  let hostname;
  try {
    hostname = new URL(String(url)).hostname.toLowerCase();
  } catch {
    return false;
  }
  return allowedHosts.some(
    (allowed) => hostname === allowed || hostname.endsWith(`.${allowed}`),
  );
}

export function stripControl(value) {
  let output = "";
  for (const char of String(value)) {
    const code = char.codePointAt(0);
    output += code < 32 || code === 127 ? " " : char;
  }
  return output;
}

function cleanParam(value) {
  if (value === null || value === undefined) return "";
  return stripControl(value).trim().slice(0, MAX_PARAM_LENGTH);
}

export function buildAffiliateUrl(baseUrl, params = {}, { allowedHosts = [] } = {}) {
  let url;
  try {
    url = new URL(String(baseUrl || "").trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  if (!isHostAllowed(url, allowedHosts)) return null;

  for (const [key, value] of Object.entries(params)) {
    if (!PARAM_KEY.test(key)) continue;
    const clean = cleanParam(value);
    if (!clean) continue;
    url.searchParams.set(key, clean);
  }
  return url.toString();
}

export function buildUtmUrl(baseUrl, utm = {}, options = {}) {
  return buildAffiliateUrl(
    baseUrl,
    {
      utm_source: utm.source,
      utm_medium: utm.medium,
      utm_campaign: utm.campaign,
      utm_content: utm.content,
      utm_term: utm.term,
    },
    options,
  );
}
