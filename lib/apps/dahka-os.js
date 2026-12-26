import {
  AppInputError,
  asEnum,
  asList,
  asNumber,
  asString,
  clampNumber,
  normalizeText,
  round2,
} from "./validation.js";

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

  const seen = new Set();
  for (const app of apps) {
    const key = normalizeText(app.name);
    if (seen.has(key)) {
      throw new AppInputError(`Service en double dans la liste : « ${app.name} ».`);
    }
    seen.add(key);
  }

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
  // "operational" exige un parc entièrement sain : un service dégradé, un
  // incident ouvert ou une disponibilité sous 99 % (le seuil des bloqueurs
  // ci-dessous) ne doit jamais être masqué par une bonne moyenne. Sans ce
  // dernier critère, un parc à 92 % ressortait "operational" avec un
  // bloqueur et « aucune action requise ».
  const readiness =
    down.length === 0 &&
    degraded.length === 0 &&
    incidents === 0 &&
    apps.every((app) => app.uptime >= 99) &&
    score >= 90
      ? "operational"
      : score >= 70
        ? "watch"
        : "critical";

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
    nextAction:
      down.length > 0
        ? `Rétablir en priorité : ${down.map((app) => app.name).join(", ")}.`
        : degraded.length > 0
          ? `Surveiller et corriger : ${degraded.map((app) => app.name).join(", ")}.`
          : incidents > 0
            ? "Clore les incidents ouverts puis revérifier les sondes."
            : apps.some((app) => app.uptime < 99)
              ? `Relever la disponibilité sous 99 % : ${apps
                  .filter((app) => app.uptime < 99)
                  .map((app) => app.name)
                  .join(", ")}.`
              : "Aucune action requise ; continuer la surveillance.",
    apps,
  };
}
