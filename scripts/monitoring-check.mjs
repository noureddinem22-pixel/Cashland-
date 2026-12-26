// Collecte les healthchecks DAHKA et juge avec lib/monitoring/checks.js.
// Usage : node scripts/monitoring-check.mjs [--json]
// Code de sortie 1 si une cible échoue, 0 sinon. Lecture seule, aucun secret.
import {
  MONITORING_TARGETS,
  evaluateCheck,
  summarizeChecks,
} from "../lib/monitoring/checks.js";

const asJson = process.argv.includes("--json");
const results = [];
for (const target of MONITORING_TARGETS) {
  let observation = null;
  try {
    const res = await fetch(target.url, {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
      redirect: "follow",
    });
    let body = null;
    if (target.kind === "health") body = await res.json().catch(() => null);
    observation = { httpStatus: res.status, checkedAt: Date.now(), body };
  } catch {
    observation = null;
  }
  results.push({
    ...evaluateCheck(target, observation),
    url: target.url,
    checkedAt: new Date().toISOString(),
  });
}
const summary = summarizeChecks(results);
if (asJson) {
  console.log(JSON.stringify({ summary, results }, null, 2));
} else {
  for (const r of results)
    console.log(`${r.ok ? "OK " : "KO "} ${r.id} — ${r.status} (${r.reason})`);
  console.log(
    `Bilan : ${summary.ok}/${summary.total} OK${summary.healthy ? "" : " — échecs : " + summary.failing.join(", ")}`,
  );
}
process.exit(summary.healthy ? 0 : 1);
