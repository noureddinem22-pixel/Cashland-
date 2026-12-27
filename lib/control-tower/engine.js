import { CONTROL_TOWER_SNAPSHOT } from "./snapshot.js";

// Moteur déterministe NEXUS CONTROL TOWER : recalcule les compteurs du
// registre depuis l'instantané daté et refuse tout instantané incohérent
// (critères par application différents de 14, identifiants en double,
// statut inconnu). Aucun réseau, aucune donnée personnelle, aucun revenu
// autre que le revenu prouvé de l'instantané.
const STATUSES = new Set(["EN PRODUCTION", "EN COURS", "BLOQUÉ"]);
// Organisation totale du groupe (arbre DAHKA ONE UNIVERSE du 27/12/2026) :
// chaque application appartient à exactement une branche ; les services
// partagés restent des fonctions du socle, pas des applications inventées.
export const BRANCHES = ["nexus", "platform", "ai", "aura", "business"];
const NEXT_OWNER = {
  "first-sale": "market",
  quote: "market",
  verify: "agent",
  decision: "owner",
  internal: "agent",
  blocked: "owner",
};
export const CRITERIA_PER_APP = 14;

export function summarizeControlTower(snapshot = CONTROL_TOWER_SNAPSHOT) {
  const seen = new Set();
  const totals = { proven: 0, absent: 0, toVerify: 0 };
  const byStatus = { "EN PRODUCTION": 0, "EN COURS": 0, "BLOQUÉ": 0 };
  for (const app of snapshot.apps) {
    if (seen.has(app.id)) throw new Error(`duplicate app id: ${app.id}`);
    seen.add(app.id);
    if (!STATUSES.has(app.status)) throw new Error(`unknown status: ${app.status}`);
    if (!BRANCHES.includes(app.branch)) throw new Error(`unknown branch: ${app.branch}`);
    if (!NEXT_OWNER[app.next]) throw new Error(`unknown next action: ${app.next}`);
    if (app.status === "BLOQUÉ" ? app.path !== null : !/^\/[a-z0-9-]+$/.test(app.path || "")) {
      throw new Error(`invalid functional test path for ${app.id}`);
    }
    const sum = app.proven + app.absent + app.toVerify;
    if (sum !== CRITERIA_PER_APP) {
      throw new Error(`checklist sum for ${app.id} is ${sum}, expected ${CRITERIA_PER_APP}`);
    }
    totals.proven += app.proven;
    totals.absent += app.absent;
    totals.toVerify += app.toVerify;
    byStatus[app.status] += 1;
  }
  // Readiness = part prouvée de la checklist (jamais un statut "terminé") ;
  // priorité commerciale déterministe selon la prochaine action prouvée.
  const apps = snapshot.apps.map((app) => ({
    ...app,
    readinessPercent: Math.round((app.proven / CRITERIA_PER_APP) * 100),
    commercialPriority:
      app.next === "first-sale" ? 1
      : app.next === "quote" ? 2
      : app.next === "verify" ? 3
      : app.next === "decision" ? 4
      : app.next === "internal" ? 5
      : 6,
    nextOwner: NEXT_OWNER[app.next],
    functionalTest: app.path
      ? { path: app.path, expectedHttpStatus: 200, runnable: true }
      : { path: null, expectedHttpStatus: null, runnable: false },
  }));
  // Organisation totale : compteurs recalculés par branche, jamais saisis.
  const organization = BRANCHES.map((branch) => {
    const members = apps.filter((app) => app.branch === branch);
    const proven = members.reduce((sum, app) => sum + app.proven, 0);
    return {
      branch,
      applications: members.length,
      provenCriteria: proven,
      totalCriteria: members.length * CRITERIA_PER_APP,
      readinessPercent: members.length
        ? Math.round((proven / (members.length * CRITERIA_PER_APP)) * 100)
        : 0,
      blocked: members.filter((app) => app.status === "BLOQUÉ").length,
      appIds: members.map((app) => app.id),
    };
  });
  // File de réparation : priorité commerciale d'abord, readiness croissante
  // ensuite ; une application bloquée reste visible en fin de file.
  const repairQueue = [...apps]
    .sort(
      (a, b) =>
        a.commercialPriority - b.commercialPriority ||
        a.readinessPercent - b.readinessPercent ||
        a.id.localeCompare(b.id),
    )
    .map((app) => app.id);
  return {
    date: snapshot.date,
    applications: snapshot.apps.length,
    byStatus,
    criteria: { ...totals, total: totals.proven + totals.absent + totals.toVerify },
    provenRevenueEur: snapshot.provenRevenueEur,
    apps,
    organization,
    repairQueue,
    functionalTests: {
      total: apps.length,
      runnable: apps.filter((app) => app.functionalTest.runnable).length,
      blocked: apps.filter((app) => !app.functionalTest.runnable).length,
    },
  };
}
