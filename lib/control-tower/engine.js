import { CONTROL_TOWER_SNAPSHOT } from "./snapshot.js";

// Moteur déterministe NEXUS CONTROL TOWER : recalcule les compteurs du
// registre depuis l'instantané daté et refuse tout instantané incohérent
// (critères par application différents de 14, identifiants en double,
// statut inconnu). Aucun réseau, aucune donnée personnelle, aucun revenu
// autre que le revenu prouvé de l'instantané.
const STATUSES = new Set(["EN PRODUCTION", "EN COURS", "BLOQUÉ"]);
export const CRITERIA_PER_APP = 14;

export function summarizeControlTower(snapshot = CONTROL_TOWER_SNAPSHOT) {
  const seen = new Set();
  const totals = { proven: 0, absent: 0, toVerify: 0 };
  const byStatus = { "EN PRODUCTION": 0, "EN COURS": 0, "BLOQUÉ": 0 };
  for (const app of snapshot.apps) {
    if (seen.has(app.id)) throw new Error(`duplicate app id: ${app.id}`);
    seen.add(app.id);
    if (!STATUSES.has(app.status)) throw new Error(`unknown status: ${app.status}`);
    const sum = app.proven + app.absent + app.toVerify;
    if (sum !== CRITERIA_PER_APP) {
      throw new Error(`checklist sum for ${app.id} is ${sum}, expected ${CRITERIA_PER_APP}`);
    }
    totals.proven += app.proven;
    totals.absent += app.absent;
    totals.toVerify += app.toVerify;
    byStatus[app.status] += 1;
  }
  return {
    date: snapshot.date,
    applications: snapshot.apps.length,
    byStatus,
    criteria: { ...totals, total: totals.proven + totals.absent + totals.toVerify },
    provenRevenueEur: snapshot.provenRevenueEur,
    // Readiness = part prouvée de la checklist (jamais un statut "terminé") ;
    // priorité commerciale déterministe selon la prochaine action prouvée.
    apps: snapshot.apps.map((app) => ({
      ...app,
      readinessPercent: Math.round((app.proven / CRITERIA_PER_APP) * 100),
      commercialPriority:
        app.next === "first-sale" ? 1
        : app.next === "quote" ? 2
        : app.next === "verify" ? 3
        : app.next === "decision" ? 4
        : app.next === "internal" ? 5
        : 6,
    })),
  };
}
