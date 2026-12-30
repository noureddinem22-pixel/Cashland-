const DEFAULT_WORKER_URL = "https://dahka-chatbot-ai-live.noureddinem22.workers.dev";

function normalizeUrl(value) {
  return (value || "").trim().replace(/\/+$/, "");
}

export function getWorkerConfig(env = process.env) {
  const preview = env.VERCEL_ENV === "preview";
  const strict = env.DAHKA_PREVIEW_STRICT === "true";
  const previewUrl = normalizeUrl(env.DAHKA_PREVIEW_WORKER_URL);
  const url = previewUrl || normalizeUrl(env.DAHKA_WORKER_URL) || DEFAULT_WORKER_URL;
  return {
    url,
    preview,
    strict,
    missingPreviewWorker: preview && strict && !previewUrl,
  };
}

export const WORKER_URL = getWorkerConfig().url;

// Replies follow the interface language only when the owner opts in: the
// Worker prompt, the marketing copy and the evaluation set assume French/Darija.
export function isChatMultilingual(env = process.env) {
  const value = String(env.CHAT_MULTILINGUAL_REPLIES || "").trim().toLowerCase();
  return value === "true" || value === "1";
}

export const LIMITS = Object.freeze({
  maxMessages: 20,
  maxMessageLength: 4000,
  maxForwardLength: 1100,
  maxBodyBytes: 32 * 1024,
  historyWindow: 8,
});
