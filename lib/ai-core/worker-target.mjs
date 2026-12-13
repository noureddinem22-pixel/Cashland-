export const LIVE_AI_CORE_WORKER_URL =
  "https://dahka-chatbot-ai-live.noureddinem22.workers.dev";

export function resolveAiCoreWorkerUrl(env = process.env) {
  const environment = env.VERCEL_ENV || "development";

  // Production stays pinned to the existing live endpoint.
  if (environment === "production") return LIVE_AI_CORE_WORKER_URL;

  // Preview and local development must explicitly use an isolated Worker.
  const candidate = env.DAHKA_AI_WORKER_URL;
  if (typeof candidate !== "string" || candidate.length === 0) return null;

  try {
    const url = new URL(candidate);
    if (
      url.protocol !== "https:" ||
      !url.hostname.endsWith(".workers.dev") ||
      url.username ||
      url.password ||
      url.origin === LIVE_AI_CORE_WORKER_URL
    ) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}
