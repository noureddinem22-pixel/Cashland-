const DEFAULT_SITE_URL = "https://dahka-chatbot-repaired.vercel.app";

function usableUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol === "https:" || url.hostname === "localhost") {
      return url.origin;
    }
  } catch {
    return null;
  }
  return null;
}

export function getSiteUrl(env = process.env) {
  return (
    usableUrl(env.SITE_URL) ||
    usableUrl(env.BILLING_SITE_URL) ||
    DEFAULT_SITE_URL
  );
}
