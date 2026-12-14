# GLOBAL_INVENTORY — DAHKA ONE UNIVERSE

Date : 2026-12-14T16:41Z
Auteur : OpenHands (agent), sur mandat du propriétaire `noureddinem22-pixel`.
Périmètre réellement accessible : identité GitHub `noureddinem22-pixel`, dépôt
`Cashland-` cloné dans `/workspace/project/Cashland-`.

Légende : **CONFIRMÉ** (constaté), **TESTÉ** (exécuté avec résultat),
**PRÉPARÉ** (écrit, pas encore actif), **BLOQUÉ** (action propriétaire requise),
**INCONNU** (aucune preuve disponible).

---

## 1. Dépôt de mission

| Élément | Valeur | Statut |
| --- | --- | --- |
| Dépôt cité par la mission | `https://github.com/noureddinem22-pixel/-nexus-v4.` | **BLOQUÉ** — `GET /repos/noureddinem22-pixel/-nexus-v4` renvoie **404** avec le jeton courant |
| Dépôt réellement accessible | `noureddinem22-pixel/Cashland-` (public, JavaScript) | **CONFIRMÉ** |
| `main` local et distant | `df2dc33` (docs-only au-dessus de `8fe5a20`) | **CONFIRMÉ** (`git rev-parse HEAD`) |

Le dépôt `-nexus-v4.` est référencé comme **privé** dans
`docs/INVENTORY-2026-12-13.md`. Le jeton disponible n'a pas le périmètre `repo`
pour les dépôts privés : il ne voit que les dépôts publics.

## 2. Dépôts GitHub

### 2.1 Visibles via l'API (21 dépôts publics)

| Dépôt | Langage | Taille (Ko) | Dernier push | Rôle retenu |
| --- | --- | ---: | --- | --- |
| `Cashland-` | JavaScript | 397 | 2026-12-14 | **Application DAHKA (dahka-chatbot)** — auditée, testée |
| `Acode` | JavaScript | 64445 | 2026-12-13 | Fork upstream, hors périmètre |
| `Couscous` | TypeScript | 33 | 2026-12-14 | Non audité |
| `blank-app` | Python | 110 | 2026-12-14 | Doublon probable |
| `blank-app-1` | Python | 42 | 2026-12-14 | Doublon probable |
| `blank-app-2` | Python | 108 | 2026-12-14 | Doublon probable |
| `macinis` | TypeScript | 23 | 2026-12-13 | Non audité |
| `slack-agent` | TypeScript | 23 | 2026-12-13 | Non audité |
| `feature-flag-launchdarkly` | TypeScript | 48 | 2026-12-13 | Non audité |
| `b2b-ai-os` | — | 14 | 2026-09-28 | Non audité |
| `chatbot` | Python | 6 | 2026-09-27 | Non audité |
| `support-tickets` | Python | 6 | 2026-09-27 | Doublon probable |
| `support-tickets-1` | Python | 6 | 2026-09-27 | Doublon probable |
| `gdp-dashboard` | Python | 129 | 2026-12-13 | Doublon probable |
| `gdp-dashboard-1/2/3` | Python | ~125 | 2026-09-27 | Doublons probables |
| `gdp-dashboard-template` | — | 128 | 2024-08-09 | Fork + template |
| `nouni` | TypeScript | 25 | 2026-12-13 | Non audité |
| `nouniiii` | — | 0 | 2026-10-03 | Vide |
| `nextjs-commerce` | — | 0 | 2026-10-02 | Vide |

### 2.2 Dépôts privés référencés mais **inaccessibles** (404)

`-nexus-v4.`, `88`, `eve-slack`, `eve-slack-agent`, `jev-and-ai-sdk`,
`marketing-team-eve-template`, `my-vercel-neon-app`, `stripe-secret-key-review`,
`vercel-with-neon-postgres`.

Statut : **BLOQUÉ** — le jeton courant ne peut pas les lire. Aucune suppression,
renommage ni archivage n'a été effectué.

## 3. Application `Cashland-` (dahka-chatbot)

| Composant | Détail | Statut |
| --- | --- | --- |
| Framework | Next.js `16.5.1` (App Router), React `19.3.1`, Node `>=20` | **CONFIRMÉ** (`package.json`) |
| Type de module | ESM (`"type": "module"`) | **CONFIRMÉ** |
| Routes UI | `/`, `/pricing`, `/organigramme`, pages légales `/cgv`, `/confidentialite`, `/contact`, `/mentions-legales`, `robots.txt` | **CONFIRMÉ** (build) |
| Routes API | `/api/chat`, `/api/health`, `/api/billing/{activate,checkout,license,portal,return,status,webhook}`, `/api/ai-core/{agents,health,inference,tasks}` | **CONFIRMÉ** (build) |
| Worker amont | Cloudflare Worker `dahka-chatbot-ai-live.noureddinem22.workers.dev` | **CONFIRMÉ** (workflows + health) |
| Base de données | Aucune en production ; migrations SQL pour AI Core et facturation | **CONFIRMÉ** |
| Auth | Aucune (pas de compte utilisateur) | **CONFIRMÉ** |

### 3.1 Workflows CI/CD présents

`chat-api-tests.yml`, `e2e.yml`, `codeql.yml`, `ai-core-rls.yml`,
`deploy-retry.yml`, `production-smoke.yml`, `vercel-deploy.yml`,
**`uptime-monitor.yml` (ajouté 2026-12-14, PRÉPARÉ)**.

### 3.2 Tests présents

`tests/*.test.js` (unitaires + intégration), `tests/e2e/chat.spec.js`
(Playwright). Total exécuté localement : **248** (246 pass, 2 skipped sans base).

## 4. Services externes — état réel vérifié

| Service | Vérification | Statut |
| --- | --- | --- |
| GitHub | API accessible, 272 runs Actions | **CONFIRMÉ** |
| Vercel (production) | `/api/health` HTTP 200, commit `8fe5a20`, version `2.1` | **CONFIRMÉ** |
| Vercel (déploiement) | Statut `main` = `failure` « rate limited — retry in 24 hours » | **CONFIRMÉ** |
| Cloudflare Worker | Utilisé en production via `/api/health` (`engineConfigured:true`) | **CONFIRMÉ** (indirect) |
| Supabase | MCP `supabase_list_organizations` → **401 Unauthorized** | **BLOQUÉ** |
| Neon / Railway / Shopify / Base44 | Aucun accès, aucun jeton disponible | **INCONNU** |
| Stripe | Code présent, aucun accès compte/Sandbox, `BILLING_ENABLED` non défini | **BLOQUÉ** |
| Upstash (cap Pro) | Code présent, variables absentes | **INCONNU** |
| PostgreSQL | Tests RLS sautés faute de `DATABASE_URL` | **BLOQUÉ** |

## 5. Applications nommées par la mission (Phase 4)

| Application demandée | Preuve d'existence | Statut |
| --- | --- | --- |
| 1. CLIC DINO | Aucun dépôt, aucun dossier | **INCONNU / BLOQUÉ** |
| 2. NEXUS Business AI | Seulement agent `nexus-master` désactivé + page organigramme | **INCONNU** |
| 3. NEXUS Repair AI | Aucun code | **INCONNU** |
| 4. BOALEM AI | Agent `boalem-ai` désactivé (registre) | **INCONNU** |
| 5. DziriGPT Infinity | Agent `dzirigpt-ai` désactivé (registre) | **INCONNU** |
| 6. AURA Automation Hub | Aucun code | **INCONNU** |
| 7. DAHKA OS | Aucun code (nom d'organisation uniquement) | **INCONNU** |
| 8. DREAMING | Aucun code | **INCONNU** |
| 9. DAHKA FIN-LOG | Aucun code | **INCONNU** |
| 10. INNOVATEPRO | Aucun code | **INCONNU** |
| 11. PROOFFLOW | Aucun code | **INCONNU** |
| 12. PROJECTFLOW | Aucun code | **INCONNU** |

Les identifiants `nexus-master`, `boalem-ai`, `dzirigpt-ai` existent uniquement
comme **entrées de registre désactivées** dans `config/ai-core/agents.json`
(`enabled:false`, `permission:"read"`). Ce ne sont pas des applications.

**Aucune de ces 12 applications n'existe dans un dépôt accessible.** Elles ne
peuvent donc pas être « finalisées » sans le code source (probablement dans le
dépôt privé `-nexus-v4.` inaccessible).

## 6. PR ouvertes

| PR | Titre | État | Checks | Statut |
| --- | --- | --- | --- | --- |
| #41 | feat(billing): international plans, pricing, webhooks and invoices | Ouverte, `mergeable_state: clean`, 49 fichiers, +5628/−253 | test, e2e, CodeQL, Vercel : **tous verts** | **PRÉPARÉ** — revue propriétaire requise avant fusion |

Aucune autre PR ouverte. Aucune issue ouverte.
