// Monitoring léger DAHKA — évaluation pure des healthchecks.
// Aucun appel réseau ici : le script scripts/monitoring-check.mjs collecte,
// cette fonction juge. Un statut sans preuve fraîche n'est jamais "ok".

export const MONITORING_TARGETS = [
  { id: "commerce-guardian", name: "Commerce Guardian", url: "https://dahka-chatbot-repaired.vercel.app/commerce-guardian", kind: "page" },
  { id: "dahka-health", name: "DAHKA health API", url: "https://dahka-chatbot-repaired.vercel.app/api/health", kind: "health" },
  { id: "dreaming", name: "DREAMING catalogue", url: "https://dreaming-catalogue-autonome.pages.dev", kind: "page" },
];

export function evaluateCheck(target, observation, now = Date.now()) {
  if (!target || !target.id || !target.url) {
    return { id: target?.id ?? null, status: "invalid", ok: false, reason: "cible invalide" };
  }
  if (!observation || typeof observation.httpStatus !== "number") {
    return { id: target.id, status: "unknown", ok: false, reason: "aucune observation fraîche" };
  }
  const ageMs = typeof observation.checkedAt === "number" ? now - observation.checkedAt : null;
  if (ageMs === null || ageMs < 0 || ageMs > 15 * 60 * 1000) {
    return { id: target.id, status: "stale", ok: false, reason: "observation trop ancienne ou non datée" };
  }
  if (observation.httpStatus < 200 || observation.httpStatus >= 400) {
    return { id: target.id, status: "down", ok: false, reason: `HTTP ${observation.httpStatus}` };
  }
  if (target.kind === "health" && observation.body?.ready !== true) {
    return { id: target.id, status: "degraded", ok: false, reason: "healthcheck joignable mais ready != true" };
  }
  return { id: target.id, status: "ok", ok: true, reason: `HTTP ${observation.httpStatus}` };
}

export function summarizeChecks(results) {
  const list = Array.isArray(results) ? results : [];
  return {
    total: list.length,
    ok: list.filter((r) => r.ok).length,
    failing: list.filter((r) => !r.ok).map((r) => r.id),
    healthy: list.length > 0 && list.every((r) => r.ok),
  };
}
