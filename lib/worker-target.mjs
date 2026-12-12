export const LIVE_WORKER_URL = "https://dahka-chatbot-ai-live.noureddinem22.workers.dev";

export function getWorkerBaseUrl(env = process.env) {
  const environment = env.VERCEL_ENV || "development";

  // Production keeps the existing live endpoint. Preview and local environments
  // must explicitly opt into a dedicated, HTTPS workers.dev endpoint.
  if (environment === "production") return LIVE_WORKER_URL;

  const candidate = env.DAHKA_WORKER_URL;
  if (typeof candidate !== "string" || candidate.length === 0) return null;

  try {
    const url = new URL(candidate);
    if (
      url.protocol !== "https:" ||
      !url.hostname.endsWith(".workers.dev") ||
      url.username ||
      url.password ||
      url.origin === LIVE_WORKER_URL
    ) return null;
    return url.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}
