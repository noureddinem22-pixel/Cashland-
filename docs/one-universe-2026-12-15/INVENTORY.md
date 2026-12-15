# INVENTORY — Inventaire des dépôts et applications

Date d'audit : 2026-12-15 (UTC)
Opérateur : `noureddinem22-pixel`
Méthode : API GitHub (`GET /user/repos`, `affiliation=owner,collaborator,organization_member`), lecture des arbres `git/trees?recursive=1`, docs `ops/catalog.json` et `docs/INVENTORY-2026-12-13.md`.
Portée : lecture seule. Aucun dépôt supprimé, renommé, archivé ou déployé.

## 1. Preuves de collecte

- `GET /user/repos` → **31 dépôts** accessibles au jeton.
- Clone local disponible : **`Cashland-` uniquement** (`/workspace/project/Cashland-`, branche `main`, HEAD `ece557e`).
- `-nexus-v4.` : dernier push **2026-12-15T17:14:54Z** (le plus récent avec Cashland-).
- Aucun autre dépôt n'est cloné localement ; les autres n'ont donc pas été compilés ni testés (voir BLOCKERS.md).

## 2. Dépôts — état réel (métadonnées API fraîches)

| Dépôt | Visibilité | Langage | Taille | Dernier push | Rôle / constat |
| --- | --- | --- | --- | --- | --- |
| `Cashland-` | public | JavaScript | ~509 Ko | 2026-12-15 | **Application principale** : chatbot DAHKA (FR/Darija), DAHKA Billing, AI Core. Vérifiée, testée, build OK. |
| `-nexus-v4.` | privé | JavaScript | ~1,3 Mo | 2026-12-15 | **Plateforme NEXUS / DAHKA ONE UNIVERSE** : catalogue, control tower, workflows, moteur commercial. Actif. |
| `b2b-ai-os` | public | — | 14 Ko | 2026-09-28 | **Incomplet** : arbre = `LICENSE` + `README.md` seulement. Pas d'application. |
| `Acode` | public | JS | 64 Mo | 2026-12-13 | Fork upstream (éditeur Android/iOS). Hors périmètre DAHKA. |
| `Couscous` | public | TypeScript | 33 Ko | 2026-12-14 | Non audité. |
| `blank-app`, `blank-app-1`, `blank-app-2` | public | Python | 41–76 Ko | 2026-10 → 2026-12-15 | **Doublons probables** (templates). |
| `chatbot` | public | Python | 6 Ko | 2026-09-27 | Non audité, ancien prototype. |
| `eve-slack`, `eve-slack-agent` | privé | TypeScript | 14 Ko | 2026-09 | **Doublons probables**. |
| `feature-flag-launchdarkly` | public | TypeScript | 47 Ko | 2026-12-13 | Non audité. |
| `gdp-dashboard`, `-1`, `-2`, `-3`, `-template` | public | Python | 125–128 Ko | 2024–2026 | **Doublons / template**. |
| `jev-and-ai-sdk` | privé | TypeScript | 129 Ko | 2026-12-13 | Non audité. |
| `macinis` | public | TypeScript | 14 Ko | 2026-12-13 | Non audité. |
| `marketing-team-eve-template` | privé | TypeScript | 220 Ko | 2026-09-28 | Template. |
| `my-vercel-neon-app`, `vercel-with-neon-postgres` | privé | TypeScript | 267 Ko | 2026-09-28 | **Doublons probables**. |
| `nextjs-commerce` | public | — | 0 Ko | 2026-10-02 | **Vide**. |
| `nouni`, `nouniiii` | public | TypeScript | 14 Ko / 0 | 2026-09 → 2026-10 | `nouniiii` **vide**. |
| `slack-agent` | public | TypeScript | 14 Ko | 2026-12-13 | Non audité. |
| `stripe-secret-key-review` | privé | TypeScript | 191 Ko | 2026-12-13 | Revue Stripe (sensible — accès restreint). |
| `support-tickets`, `support-tickets-1` | public | Python | 6 Ko | 2026-09-27 | **Doublons probables**. |
| `agent-commerce-analytics-template` | public (org) | — | — | 2026-10-01 | Template analytics. |

> Les tailles/dates proviennent de l'API au 2026-12-15. Le détail complet figure dans `docs/INVENTORY-2026-12-13.md` (inventaire antérieur, cohérent).

## 3. Applications réelles et propriétaire

| Application | Dépôt | Propriétaire technique | Statut vérifié |
| --- | --- | --- | --- |
| Chatbot DAHKA (FR/Darija) + site public | `Cashland-` | opérateur | **En production** (voir DEPLOYMENT_READINESS.md) |
| DAHKA Billing (Stripe/Polar/manuel) | `Cashland-` (`lib/billing`, `app/api/billing`) | opérateur | Code complet + tests ; **désactivé par défaut** |
| AI Core (inférence, tâches, RLS) | `Cashland-` (`lib/ai-core`, `app/api/ai-core`) | opérateur | Code complet + tests ; **fail-closed** sans variables |
| NEXUS CONTROL / DAHKA ONE UNIVERSE | `-nexus-v4.` | opérateur | Foundation, preview privée ; **pas plateforme prod** |
| DREAMING, DAHKA OS, BOALEM AI, CLIC DINO | `-nexus-v4.` (catalogue) | opérateur | Déclarés, non certifiés live |
| Moteur commercial (order state machine) | `-nexus-v4.` (`src/`, `schemas/`) | opérateur | Logique + tests ; **pas de service de paiement prod** |

## 4. Dépendances (Cashland-)

- Runtime : `next@16.5.1`, `react@19.3.1`, `react-dom@19.3.1`, `pg@^8.16.3`.
- Dev : `eslint`, `@playwright/test`, `prettier@3.10.3`.
- Override : `postcss@^8.5.35` (correctif avis haute sévérité).
- `npm audit --audit-level=high` → **0 vulnérabilité**.
- Services externes : Worker Cloudflare (URL dans `lib/config.js`), Stripe/Polar (optionnel), Upstash (optionnel), PostgreSQL (optionnel, AI Core/accounts).

## 5. Environnements / déploiements réellement accessibles

| Environnement | Preuve | État |
| --- | --- | --- |
| Production Vercel `dahka-chatbot-repaired.vercel.app` | `GET /api/health` → 200, `commit=ece557e…`, `engine=cloudflare-workers-ai`, `rateLimiterConfigured=true` | **Live, commit = HEAD local** |
| En-têtes sécurité prod | CSP, HSTS `preload`, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy | Présents |
| Cloudflare Pages (NEXUS/DREAMING) | `ops/catalog.json` (audité 2026-12-03) | Preview privée, Access owner-only ; pas de déploiement main courant |
| Bases PostgreSQL | `db/migrations/0001,0002` | Migrations présentes ; **aucune base de production auditée** |

## 6. Doublons / projets incomplets / abandonnés

- **Incomplets** : `b2b-ai-os` (README+LICENSE), `nextjs-commerce` (vide), `nouniiii` (vide).
- **Doublons** : groupes blank-app, gdp-dashboard, eve-slack, Neon, support-tickets (voir tableau §2).
- **Abandonnés probables** (aucun push depuis > 60 j) : `chatbot`, `support-tickets*`, `eve-slack*`, `gdp-dashboard*` (hors template), `nouni`.
- Aucune suppression effectuée (règle impérative). Comparaison/consolidation proposée dans ENGINEERING_PLAN.md.

## 7. Limites de cet inventaire

- Seul `Cashland-` a été installé, testé et compilé.
- `-nexus-v4.` a été cloné (HEAD `05f5e4b`) et testé via `scripts/ci-local.mjs` : **76 checks passés, 0 échec** (voir TEST_REPORT.md §7bis). Aucun appel provider ni déploiement.
- Aucun accès prouvé aux consoles Stripe/Polar/Cloudflare/Vercel au-delà de l'URL publique et du jeton GitHub.
- L'état des 20 projets Pages et 99 Workers provient de documents, **pas d'une interrogation live des consoles**.
