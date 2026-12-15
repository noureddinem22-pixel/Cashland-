# BLOCKERS — Blocages réels et conditions de levée

Date : 2026-12-15. Un blocage = une preuve manquante, pas une supposition.

## A. Blocages de vente / monétisation

| ID | Blocage | Preuve | Levée requise |
| --- | --- | --- | --- |
| B-01 | `BILLING_COOKIE_SECRET` absent | preflight `ENTITLEMENT_SECRET_MISSING` | Générer secret ≥ 32 car., le poser en variable d'env Vercel |
| B-02 | Identité légale incomplète | preflight `LEGAL_NOT_CONFIGURED` | Renseigner les 6 `LEGAL_*` (revus par juriste) |
| B-03 | Aucun email de vente | preflight `SALES_EMAIL_MISSING` | `BILLING_SALES_EMAIL` |
| B-04 | Checkout sandbox non prouvé bout-en-bout | aucun test live sandbox exécuté | Test Stripe/Polar **test mode** : checkout→webhook→entitlement→delivery→refund |
| B-05 | Sauvegarde/restauration + RLS non testées | aucune base prod auditée | Dump+restore base jetable, exécuter `test:rls` |
| B-06 | Pays fiscal Stripe | Algérie hors liste Stripe | Confirmer pays fiscal ; sinon Polar (MoR) ou manuel |
| B-07 | TVA auto off | `TAX_AUTOMATIC_DISABLED` | Décider traitement TVA par offre/pays |

## B. Blocages plateforme / NEXUS

| ID | Blocage | Preuve | Levée |
| --- | --- | --- | --- |
| B-08 | Pas de service de paiement prod NEXUS | `ops/catalog.json` tous `publicRelease:false` | P0–P3 de l'audit NEXUS + checkout sandbox démontré |
| B-09 | 3 Workers sans contrat Wrangler | arbre `workers/` sans wrangler.toml complet | Ajouter config build/deploy ou marquer source-only |
| B-10 | `ops/catalog.json` périmé (2026-12-03) | date `lastAudited` | Rafraîchir depuis preuves provider, garder `unknown` |
| B-11 | Preview Access non re-vérifiée live | doc 2026-12-03 | Test navigateur post-login owner |
| B-12 | Quota Workers historiquement plein | doc (100/100) | Vérifier quota Cloudflare courant |

## C. Blocages d'ingénierie

| ID | Blocage | Preuve | Levée |
| --- | --- | --- | --- |
| B-13 | 38 branches divergentes, 0 PR | `git rev-list` | Revue + PR ciblées + archivage après accord |
| B-14 | Tests DB skippés sans PostgreSQL | 2 skips | Job CI PostgreSQL |
| B-15 | E2E Playwright non exécuté | navigateurs absents | `npx playwright install` en CI |
| B-16 | 29 dépôts non clonés/testés | seul Cashland- local | Phase par dépôt (deps/secrets accès) |

## D. Blocages d'accès (à clarifier avec le propriétaire)

| ID | Blocage | Détail |
| --- | --- | --- |
| B-17 | Consoles provider non interrogées | Pas d'accès API Stripe/Polar/Cloudflare/Vercel/Shopify dans cette session |
| B-18 | Bases de données | Aucune `DATABASE_URL` fournie |

## E. Ce qui n'est PAS un blocage

- Tests rouges : **aucun**.
- Build cassé : **aucun**.
- Fuite de secret : **aucune**.
- Vulnérabilité dépendance : **aucune**.
