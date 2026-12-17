import { asEnum, asList, asNumber, asString, clampNumber, round2 } from "./validation.js";

const STATUSES = ["up", "degraded", "down"];

export function controlTower(input = {}) {
  const raw = asList(input.apps, { name: "apps", min: 1, max: 50 });
  const apps = raw.map((entry, index) => {
    const name = asString(entry?.name, { name: `apps[${index}].name`, max: 120 });
    const status = asEnum(entry?.status, STATUSES, {
      name: `apps[${index}].status`,
    });
    const uptime = asNumber(entry?.uptime, {
      name: `apps[${index}].uptime`,
      min: 0,
      max: 100,
      required: false,
      fallback: status === "up" ? 100 : 0,
    });
    const incidents = asNumber(entry?.incidents, {
      name: `apps[${index}].incidents`,
      min: 0,
      max: 1000,
      required: false,
      fallback: 0,
      integer: true,
    });
    return { name, status, uptime, incidents };
  });

  const up = apps.filter((app) => app.status === "up");
  const degraded = apps.filter((app) => app.status === "degraded");
  const down = apps.filter((app) => app.status === "down");
  const incidents = apps.reduce((total, app) => total + app.incidents, 0);
  const averageUptime =
    apps.reduce((total, app) => total + app.uptime, 0) / apps.length;
  const score = clampNumber(
    round2(averageUptime - degraded.length * 3 - down.length * 15 - incidents),
    0,
    100,
  );
  const readiness = score >= 90 ? "operational" : score >= 70 ? "watch" : "critical";

  const blockers = [];
  for (const app of down) blockers.push(`${app.name} : service indisponible`);
  for (const app of degraded) blockers.push(`${app.name} : service dégradé`);
  for (const app of apps) {
    if (app.uptime < 99) blockers.push(`${app.name} : disponibilité ${app.uptime} %`);
    if (app.incidents > 0) {
      blockers.push(`${app.name} : ${app.incidents} incident(s) ouvert(s)`);
    }
  }

  return {
    score,
    readiness,
    counts: {
      total: apps.length,
      up: up.length,
      degraded: degraded.length,
      down: down.length,
      incidents,
    },
    averageUptime: round2(averageUptime),
    blockers,
    apps,
  };
}
