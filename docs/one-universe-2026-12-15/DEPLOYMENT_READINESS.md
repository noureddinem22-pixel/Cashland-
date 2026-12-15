# DEPLOYMENT_READINESS — Préparation au déploiement par application

Date : 2026-12-15. Aucun déploiement effectué cette session.

## 1. Chatbot DAHKA (`Cashland-`) — périmètre public actuel

| Critère | Preuve | État |
| --- | --- | --- |
| Tests réussis | 480 tests, 0 fail | ✅ |
| Build réussi | 40 routes, 0 warning | ✅ |
| Scan sécurité | secrets clean, `npm audit` 0 vuln, audit:repo 16/16 | ✅ |
| Configuration vérifiée | `check:env` OK | ✅ |
| Sauvegarde disponible | n/a (pas de DB pour le chat public) | ✅ (n/a) |
| Procédure de rollback | `git revert` / redeploy commit précédent via Vercel | ✅ (documenté) |
| URL de déploiement | `https://dahka-chatbot-repaired.vercel.app` | ✅ |
| Commit déployé | `ece557ec159db62b210e5fc3c00d36857b13413a` (= HEAD) | ✅ |
| En-têtes sécurité prod | CSP, HSTS preload, XFO DENY, nosniff | ✅ |

**Go/No-Go : GO** pour le périmètre déjà en production (chat + pages publiques).

## 2. DAHKA Billing — activation commerciale

| Critère | État |
| --- | --- |
| Code + tests | ✅ |
| `BILLING_COOKIE_SECRET` | ❌ absent |
| `LEGAL_*` (6 valeurs) | ❌ absent |
| `BILLING_SALES_EMAIL` | ❌ absent |
| Test sandbox bout-en-bout | ❌ non exécuté |
| Sauvegarde/restauration + RLS | ❌ non testé |
| Preflight | **BLOCKED** |

**Go/No-Go : NO-GO** pour la vente en ligne. GO possible en `MANUAL_ONLY` après secret + legal + email.

## 3. AI Core

| Critère | État |
| --- | --- |
| Code + tests (auth, RLS, inference, tasks) | ✅ |
| Gates env (`AI_CORE_INTERNAL_TOKEN`, flags) | ❌ non configurés |
| Migration appliquée sur base isolée | ❌ non prouvé |
| Inférence provider réelle + audit + approvals testés | ❌ non prouvé |

**Go/No-Go : NO-GO** (fail-closed attendu ; ne pas revendiquer « opérationnel »).

## 4. NEXUS / DAHKA ONE UNIVERSE (`-nexus-v4.`)

| Critère | État |
| --- | --- |
| Arbre source | ✅ 164 fichiers, 19 workflows, 19 scripts de test |
| Tests/build local (`ci-local.mjs`) | ✅ **76 passés, 0 échec** (HEAD `05f5e4b`) |
| Catalogue `ops/catalog.json` | ✅ 6 espaces / 15 records, tous `publicRelease:false` |
| Catalogue public | ✅ 0 offre approuvée (`offers:[]`) — conforme |
| Secrets suivis | ✅ aucun |
| Preview privée Access owner-only | ✅ (déclarée 2026-12-03, non re-vérifiée live) |
| Contrat build/deploy Workers | ❌ 3 dossiers sans Wrangler complet |
| Checkout sandbox → settlement → entitlement → delivery | ❌ non démontré |
| Backups/rollback | ❌ non prouvés |

**Go/No-Go : NO-GO** pour la production. Foundation seulement.

## 5. Autres dépôts

`b2b-ai-os` (incomplet), `nextjs-commerce`/`nouniiii` (vides), doublons templates : **non déployables en l'état**, aucune action (pas de suppression).

## 6. Procédure de rollback standard (Cashland-)

1. Identifier le dernier commit vert sur `main` (`git log`).
2. `git revert <commit>` ou redéploiement du commit précédent via le dashboard Vercel / `vercel-deploy.yml`.
3. Vérifier `GET /api/health` (commit attendu) + en-têtes + `/pricing`.
4. Si billing actif : vérifier `/api/billing/status` et idempotence webhooks.
