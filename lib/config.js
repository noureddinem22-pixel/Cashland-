const DEFAULT_WORKER_URL = "https://dahka-chatbot-ai-live.noureddinem22.workers.dev";

export const WORKER_URL = (
  process.env.DAHKA_WORKER_URL || DEFAULT_WORKER_URL
).replace(/\/+$/, "");

export const LIMITS = Object.freeze({
  maxMessages: 20,
  maxMessageLength: 4000,
  maxForwardLength: 1100,
  maxBodyBytes: 32 * 1024,
  historyWindow: 8,
});
