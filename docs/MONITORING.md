# Monitoring DAHKA — vague de finition 1 (26/12/2026)

Le critère `monitoring` était absent pour 13 applications sur 14 au registre
NEXUS. Cette vague pose le socle transverse, sans service payant :

- `lib/monitoring/checks.js` — évaluation pure et testée des healthchecks.
  Règle : sans observation fraîche (moins de 15 minutes), jamais « ok ».
- `scripts/monitoring-check.mjs` — collecte en lecture seule des cibles
  publiques (Commerce Guardian, `/api/health`, catalogue DREAMING),
  bilan horodaté, code de sortie 1 si une cible échoue.
  Usage : `node scripts/monitoring-check.mjs [--json]`
- `tests/monitoring-checks.test.js` — 7 tests du juge (ok, unknown,
  stale, down, degraded, résumé).

## Ce que cela prouve, et ce que cela ne prouve pas

Prouve : les surfaces publiques répondent et le healthcheck applicatif
déclare `ready: true`, au moment du contrôle.
Ne prouve pas : disponibilité continue, alertes, historique, ni la santé
des Workers/Pages dormants. Le critère `monitoring` du registre ne passe
à `true` qu'après une semaine de contrôles horodatés sans trou, reliés à
la revue hebdomadaire du lundi.

## Suite prévue (plan de finition)

1. Brancher le script à la revue hebdomadaire et consigner les bilans.
2. Ajouter les cibles au fur et à mesure des déploiements prouvés
   (jamais d'URL devinée).
3. Alertes seulement après historique fiable — pas d'alerte sur du bruit.
