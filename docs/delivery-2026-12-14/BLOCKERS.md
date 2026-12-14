# BLOCKERS — éléments non réalisables sans action propriétaire

Date : 2026-12-14T16:41Z
Règle : un blocage n'est jamais contourné. Chaque entrée donne la **commande
exacte** ou l'action dashboard nécessaire.

---

## B1 — Dépôt `-nexus-v4.` inaccessible (404) — **BLOQUÉ**

Le dépôt de mission est privé et le jeton courant ne le voit pas.

**Preuve** : `GET https://api.github.com/repos/noureddinem22-pixel/-nexus-v4` → 404.

**Action propriétaire** : créer un jeton avec le périmètre `repo` (et l'autorisation
SSO si l'organisation l'exige), puis l'exporter :

```bash
export GITHUB_TOKEN=<jeton_avec_scope_repo>
gh repo view noureddinem22-pixel/-nexus-v4 --json name,visibility,defaultBranchRef
```

## B2 — 9 dépôts privés non audités — **BLOQUÉ**

`88`, `eve-slack`, `eve-slack-agent`, `jev-and-ai-sdk`,
`marketing-team-eve-template`, `my-vercel-neon-app`, `stripe-secret-key-review`,
`vercel-with-neon-postgres`, `-nexus-v4.`.

**Action propriétaire** : même jeton que B1. Ensuite, par dépôt :

```bash
gh repo clone noureddinem22-pixel/<depot> /workspace/audit/<depot>
```

## B3 — Secrets Vercel absents (cause du seul échec Actions) — **BLOQUÉ**

Run `49172552468` (workflow_dispatch, `main`) : étape « Check Vercel credentials »
en échec, `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` vides.

**Action propriétaire** :

```bash
gh secret set VERCEL_TOKEN       --repo noureddinem22-pixel/Cashland-
gh secret set VERCEL_ORG_ID      --repo noureddinem22-pixel/Cashland-
gh secret set VERCEL_PROJECT_ID  --repo noureddinem22-pixel/Cashland-
```

Valeurs : `VERCEL_TOKEN` = jeton personnel Vercel ; `VERCEL_ORG_ID` et
`VERCEL_PROJECT_ID` dans `.vercel/project.json` (`vercel link`).

## B4 — Rate limit de déploiement Vercel — **BLOQUÉ**

Statut du commit `main` (`df2dc33`) : `Vercel: failure — Deployment rate limited —
retry in 24 hours`.

Cause racine documentée : deux projets Vercel connectés au même dépôt
(`dahka-chatbot-repaired` et `dahka-commerce-guardian-pilot`).

**Action propriétaire** (Vercel → projet `dahka-commerce-guardian-pilot` →
Settings → Git → Disconnect), puis un commit docs-only pour vérifier qu'un seul
déploiement est créé. `deploy-retry.yml` ne peut agir qu'après configuration de
`VERCEL_DEPLOY_HOOK_URL` (B5).

## B5 — `VERCEL_DEPLOY_HOOK_URL` absent — **BLOQUÉ**

Le workflow `deploy-retry.yml` écrit seulement un warning sans deploy hook.

**Action propriétaire** : Vercel → projet → Settings → Git → Deploy Hooks →
créer un hook `main`, puis :

```bash
gh secret set VERCEL_DEPLOY_HOOK_URL --repo noureddinem22-pixel/Cashland-
```

## B6 — Supabase inaccessible (401) — **BLOQUÉ**

`supabase_list_organizations` → `Unauthorized. Please provide a valid access token`.

**Action propriétaire** : fournir un `SUPABASE_ACCESS_TOKEN` valide, puis :

```bash
export SUPABASE_ACCESS_TOKEN=<jeton>
```

Aucun projet Supabase n'a donc été inspecté.

## B7 — Tests RLS/migrations — **CONFIRMÉ** (PostgreSQL 17 local)

Les 2 tests conditionnés à une base ont été exécutés sur un PostgreSQL 17 local
éphémère (`dahka_test`), jamais sur la production :
- `AI Core migration applies and RLS isolates tenants on PostgreSQL` → **PASS**
- `billing accounts migration is idempotent and enables RLS` → **PASS**
- `npm test` complet : **349 pass, 0 fail, 0 skipped**.

La base de **production** n'a pas été ciblée (règle : aucune donnée écrasée).
Pour rejouer sur votre propre base isolée :

```bash
export PGHOST=... PGPORT=5432 PGUSER=... PGDATABASE=dahka_test
export PGPASSWORD=...   # ne jamais committer cette valeur
npm run test:rls
```

## B8 — Facturation désactivée (Stripe/Polar) — **BLOQUÉ**

`BILLING_ENABLED` non défini ; `/api/billing/status` → `{"plan":"free","billing":"disabled"}`.
Aucun accès au compte Stripe/Polar, aucune clé Sandbox.

**Action propriétaire** : compte marchand (Algérie hors liste Stripe → Polar/MoR),
puis clés Sandbox et `BILLING_COOKIE_SECRET` (≥32 caractères). Voir
`docs/MONETIZATION.md`.

## B9 — Shopify / Base44 / Railway / Neon — **INCONNU**

Aucun jeton, aucune preuve d'accès. Non audités.

**Action propriétaire** : fournir les accès (lecture) avant tout audit.

## B10 — 12 applications de la Phase 4 inexistantes — **BLOQUÉ**

CLIC DINO, NEXUS Business AI/Repair AI, BOALEM AI, DziriGPT Infinity,
AURA Automation Hub, DAHKA OS, DREAMING, DAHKA FIN-LOG, INNOVATEPRO,
PROOFFLOW, PROJECTFLOW : aucun code accessible.

**Action propriétaire** : fournir les dépôts ou chemins (probablement dans
`-nexus-v4.`), ou confirmer qu'elles ne sont pas encore développées.

## B11 — PR #41 : fusion interdite sans validation — **BLOQUÉ (par règle)**

PR verte et `mergeable`, mais la règle de mission interdit toute fusion sans
validation explicite du propriétaire.

**Action propriétaire** : relire puis autoriser explicitement la fusion.
