import { getApp } from "./registry.js";

export const APP_STATUSES = Object.freeze(["ready", "degraded", "blocked"]);

export function getAppStatus(slug, env = process.env) {
  const app = getApp(slug);
  if (!app) return null;
  if (slug === "clic-dino") {
    const feedConfigured = Boolean(env.CLIC_DINO_FEED_URL?.trim());
    return {
      status: feedConfigured ? "ready" : "degraded",
      feedConfigured,
      reason: feedConfigured ? "feed" : "manual",
    };
  }
  return { status: "ready", reason: "local" };
}

export function summarizeStatuses(slugs, env = process.env) {
  const counts = { ready: 0, degraded: 0, blocked: 0 };
  for (const slug of slugs) {
    const status = getAppStatus(slug, env);
    if (status) counts[status.status] += 1;
  }
  return counts;
}
