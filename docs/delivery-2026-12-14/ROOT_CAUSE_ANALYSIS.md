# ROOT_CAUSE_ANALYSIS — causes réelles des erreurs constatées

Date : 2026-12-14T16:41Z
Méthode : lecture des runs GitHub Actions via API, exécution locale réelle des
gates, inspection du code. Aucune cause n'est supposée sans preuve.

---

## RC1 — « Deploy production » en échec (run 49172552468)

| Champ | Valeur |
| --- | --- |
| Workflow | `vercel-deploy.yml` (`Deploy production`) |
| Déclencheur | `workflow_dispatch`, branche `main`, commit `fa504cc3e0` |
| Conclusion | `failure` |
| Étape fautive | **6 — « Check Vercel credentials »** |

**Symptôme** : le job échoue avant `Deploy to Vercel` (étape sautée). Le log
affiche `VERCEL_TOKEN:`, `VERCEL_ORG_ID:`, `VERCEL_PROJECT_ID:` vides, puis
`::error::Missing ... secret.`.

**Cause racine** : les trois secrets Vercel ne sont pas configurés dans le dépôt.
Le workflow fonctionne comme prévu : il échoue **fermé** plutôt que de tenter un
déploiement non authentifié.

**Ce n'est pas** un bug de code, de dépendance ou de configuration Next.js :
l'étape « Build » juste avant a réussi.

**Correctif** : configurer les secrets (voir `BLOCKERS.md` B3). Aucun changement
de code requis.

## RC2 — Deux runs « cancelled » (Chat API tests / E2E)

Runs `49239454953` et `49239454914`, branche `feat/international…`.

**Cause racine** : `concurrency: cancel-in-progress: true` annule le run précédent
lorsqu'un nouveau commit est poussé sur la même ref. C'est un comportement
**voulu**, pas une erreur. Aucune action.

## RC3 — Statut Vercel `failure` sur `main`

**Cause racine** : rate limit de déploiement Vercel
(« Deployment rate limited — retry in 24 hours »), aggravé par deux projets
Vercel connectés au même dépôt (`dahka-commerce-guardian-pilot` non déconnecté).
**Ce n'est pas** un échec de build : la production actuelle (`8fe5a20`) tourne.

**Correctif** : déconnecter le projet inutilisé (B4) ; option de repli via
`VERCEL_DEPLOY_HOOK_URL` (B5).

## RC4 — `-nexus-v4.` renvoie 404

**Cause racine** : dépôt privé ; le jeton courant n'a pas le périmètre `repo`.
L'identité authentifiée est bien `noureddinem22-pixel`, mais l'API ne renvoie que
les dépôts publics (21), pas les 9 privés référencés.

**Correctif** : jeton avec scope `repo` (B1).

## RC5 — Supabase MCP 401

**Cause racine** : `SUPABASE_ACCESS_TOKEN` invalide/absent pour le serveur MCP.

**Correctif** : fournir un jeton valide (B6).

## RC6 — 2 tests sautés

**Cause racine** : `tests/integration/ai-core-rls.test.js` et
`tests/integration/accounts-migration.test.js` exigent `DATABASE_URL`/`PG*`. Le
harnais les marque `skipped` avec le motif
`DATABASE_URL or PG* variables are not set`. Ce n'est pas un échec.

**Correctif** : fournir une base isolée (B7).

## RC7 — Dérive documentaire (corrigée)

| Document | Affirmation obsolète | Réalité vérifiée |
| --- | --- | --- |
| `AGENTS.md` | override postcss « nested under Next 15.5.29 » | Next `16.5.1` |
| `docs/DEPLOYMENT.md` | production `c3619af` en Next `15.5.29` | production `8fe5a20` en Next `16.5.1` |

**Cause racine** : docs rédigés avant la fusion Next 16 (`674d9a2`) et jamais
réactualisés. **Corrigé** le 2026-12-14 (voir `REPAIR_LOG.md`).

## RC8 — Aucune autre erreur de code détectée

Exécution locale réelle : tests 246/246, build OK, lint OK, format OK, secret scan
OK, audit dépôt 16/16, `npm audit` 0 vulnérabilité, couverture au-dessus des
seuils. Aucun `TODO/FIXME/HACK` dans `lib/`, `app/`, `scripts/`.

**Conclusion** : les seules « erreurs » restantes sont **configurationnelles ou
d'accès** (secrets, dépôts privés, services externes), pas des défauts logiciels
dans le code accessible.
