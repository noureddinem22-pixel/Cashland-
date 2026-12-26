# PROJECTFLOW

Date : 2026-12-26. Périmètre : module `projectflow` du socle `Cashland-`
(`lib/apps/projectflow.js`), slug `/apps/projectflow`, action `planProject`
de `/api/apps`. Registre NEXUS : statut EN COURS.

## Ce que le module calcule

Planification déterministe de tâches et dépendances, sans calendrier ni
persistance : ordre topologique (départage alphabétique, stable), cycles,
incohérences, tâches prêtes/bloquées, dépassement WIP, chemin critique du
travail restant et prochaines actions.

- Entrée : `tasks` (1 à 200, `{id, title, status, estimate?, dependsOn?,
  owner?}`), `wipLimit` optionnel (défaut 3). Statuts
  `todo|doing|review|done`, estimation 0–100 (défaut 1).
- Validation stricte : identifiant dupliqué rejeté (`DUPLICATE_TASK`),
  dépendance inconnue rejetée (`UNKNOWN_DEPENDENCY`) au lieu d'être écartée
  en silence, `dependsOn` doit être un tableau d'identifiants texte
  (dédupliqués). Une auto-dépendance est un cycle bloquant.
- Porte `gate` : `blocked` si cycle ou incohérence
  `DONE_BEFORE_DEPENDENCY` (tâche terminée avant sa dépendance), sinon `ok`.
  Un plan incohérent n'est jamais présenté comme vert.
- Chemin critique : plus longue chaîne d'estimations restantes (les tâches
  terminées comptent 0), départage lexicographique ; sur graphe cyclique il
  est rapporté vide plutôt que deviné.
- WIP : seules les tâches `doing` comptent contre la limite, pas `review`.
  Prochaines actions : tâches prêtes triées par estimation croissante puis
  titre, 5 maximum.
- `totalEstimate` arrondi à 2 décimales (correctif du 2026-12-26 : 0,1 + 0,2
  ne ressort plus en 0,30000000000000004).

## Preuves et limites (registre, 2026-12-26)

- Module branché sur `/api/apps` prouvé par exécution, tests dédiés et suite
  intégrée verts ; verrouillages dans `tests/finition-groupe-c.test.js`
  (arrondi, auto-dépendance, WIP `doing` uniquement).
- Pas de calendrier, pas de persistance, différenciation produit non
  établie ; workspace Base44 non vérifié.
- Fonction d'orchestration interne (recommandée) ou verticale : décision du
  propriétaire, hors périmètre technique. Durées et calendrier seulement si
  l'outil sert l'orchestration réelle.
