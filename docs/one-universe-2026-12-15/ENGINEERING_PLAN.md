# ENGINEERING_PLAN — Branches, dette et feuille de route

Date : 2026-12-15. Règle : aucune fusion, aucun `push --force`, aucune suppression.

## 1. État des branches (`Cashland-`)

- `main` = HEAD `ece557e`, arbre propre, en phase avec `origin/main`.
- **38 branches distantes divergent** de `main` ; **0 PR ouvert**.
- Analyse : ces branches sont des **instantanés plus anciens** dont le contenu a été ré-implémenté sur `main`. Preuve : `git diff origin/main..<branche>` montre 30 000+ lignes *supprimées* (fichiers présents sur main absents de la branche), pour quelques centaines d'insertions résiduelles.

| Branche (top) | ahead | behind | Net vs main | Conclusion |
| --- | --- | --- | --- | --- |
| `fix/ai-core-tenant-authorization-20261213` | 30 | 79 | +775 / −32 339 | Contenu AI Core déjà sur main (auth, worker-target) |
| `feat/ai-core-preview-worker-isolation-20261212` | 24 | 79 | +678 / −32 348 | Idem, superseded |
| `feat/dahka-ai-core-foundation` | 19 | 79 | +664 / −32 429 | Idem, superseded |
| `feat/international-monetization-20261213` | 9 | 35 | +331 / −10 385 | Superseded (billing intl présent sur main) |
| `revenue-engine-2026-12-15` | 6 | 20 | +265 / −4 631 | Superseded (billing/affiliate/analytics sur main) |
| `repair/chat-api-resilience-2026-12-12` | 11 | 79 | +188 / −32 635 | Superseded (`readJsonBody` sur main) |

## 2. Plan de réconciliation (sans écraser)

1. **Vérifier branche par branche** qu'aucun correctif unique ne subsiste : `git log --oneline origin/main..origin/<b>` et revue des insertions résiduelles.
2. Pour toute insertion réellement absente de main : **ouvrir une PR unique** (cherry-pick ciblé), pas de merge en masse.
3. Après validation propriétaire : **archiver** (jamais supprimer) les branches confirmées superseded.
4. Les 3 branches Dependabot (`globals`, `eslint/js`, `actions/checkout`) : évaluer séparément via PR dédiée.

> Aucune de ces actions n'est exécutée ici : elles requièrent la décision explicite du propriétaire (règle « ne pas merger sans décision »).

## 3. Dette technique constatée

- **Sprawl de branches** : 38 branches mortes, 0 PR → perte de traçabilité.
- **Deux systèmes de test de migration** non exécutés en CI sans base (`test:rls`, `accounts-migration` skippés) : prévoir un service PostgreSQL CI.
- **NEXUS** : 3 dossiers `workers/` sans contrat Wrangler complet → non déployables reproductiblement.

## 4. Feuille de route priorisée

### P0 — Fiabilité (fait cette session)
- [x] Baseline verte prouvée : install, tests (480), build (40 routes), lint, secrets, audit, preflight.

### P1 — Réconciliation branches + CI base de données
- [ ] Revue des 38 branches ; PR ciblées ; archivage après accord.
- [ ] Job CI PostgreSQL pour exécuter `test:rls` + `accounts-migration` réellement.

### P2 — DAHKA Billing : chemin de lancement
- [ ] Renseigner `BILLING_COOKIE_SECRET` (≥32), `LEGAL_*`, `BILLING_SALES_EMAIL`.
- [ ] `stripe:setup --apply` en **test mode** ; `billing:preflight --check-provider`.
- [ ] Test sauvegarde/restauration base + RLS sur base jetable.

### P3 — NEXUS Control Tower
- [ ] Contrats build/deploy pour les 3 Workers.
- [ ] Adaptateur lecture seule (Pages/Workers/GitHub/Shopify) sans credentials de mutation.
- [ ] Rafraîchir `ops/catalog.json` depuis preuves provider (garder `unknown` si non vérifié).

### P4 — Tests manquants
- [ ] E2E Playwright (navigateurs non installés dans ce sandbox — à câbler en CI).
- [ ] Couverture ciblée des lignes < seuil (couverture actuelle 94 % lignes / 83 % branches / 93 % fonctions).

## 5. Conventions à respecter (rappel AGENTS.md)

- ESM partout ; réglages upstream centralisés dans `lib/config.js`.
- Routes fines ; `readJsonBody` ; `Cache-Control: no-store`.
- Jamais `cf-connecting-ip` vers le Worker ; `x-forwarded-for`.
- Copie UI FR avec accents ; parité de clés i18n/billing enforced par tests.
- Ne pas ré-ajouter de `noindex` global (tue l'acquisition).
