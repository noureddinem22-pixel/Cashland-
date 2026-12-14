# DEPLOYMENT_REPORT — déploiement et plan de rollback

Date : 2026-12-14T16:41Z
Règle : aucune production n'est déclarée « opérationnelle » sans preuve live.

---

## 1. État de production (vérifié en direct)

| Élément | Valeur | Statut |
| --- | --- | --- |
| URL | `https://dahka-chatbot-repaired.vercel.app` | **CONFIRMÉ** |
| `/api/health` | HTTP 200, `status:"ok"`, `ready:true` | **TESTÉ** |
| Commit déployé | `8fe5a20458baee1036d23fb841a0cb9ef0632539` | **CONFIRMÉ** |
| Version applicative | `2.1` | **CONFIRMÉ** |
| Moteur | `cloudflare-workers-ai`, `engineConfigured:true` | **CONFIRMÉ** |
| Modèle | `@cf/qwen/qwen3.8-27b` | **CONFIRMÉ** |
| Rate limiter | `rateLimiterConfigured:true` | **CONFIRMÉ** |
| `/api/billing/status` | `{"plan":"free","billing":"disabled"}` | **TESTÉ** |
| Next.js en production | `16.5.1` (commit `8fe5a20` contient `674d9a2`) | **CONFIRMÉ** |

**Production : opérationnelle sur le plan technique** (health + billing répondent).
La facturation est **désactivée** (attendu).

## 2. Déploiements en attente / incidents

| Élément | Détail | Statut |
| --- | --- | --- |
| Statut Vercel sur `main` (`df2dc33`) | `failure` — « Deployment rate limited — retry in 24 hours » | **BLOQUÉ** |
| Portée | Seul le commit **docs** est en attente ; le code est déjà déployé | **CONFIRMÉ** |
| Cause | Deux projets Vercel connectés au même dépôt | **CONFIRMÉ** (doc) |
| Run `Deploy production` `49172552468` | échec à « Check Vercel credentials » (secrets absents) | **CONFIRMÉ** |

## 3. Chemins de déploiement (préparés)

### Option A — push sur `main` (chemin normal)
Fusionner une PR dans `main` crée un commit ; Vercel reconstruit la production
(si le rate limit est levé et si un seul projet est connecté).

```bash
gh pr checks 41 --repo noureddinem22-pixel/Cashland- --watch
```

### Option B — workflow manuel (après configuration des secrets, B3)
```bash
gh workflow run vercel-deploy.yml --repo noureddinem22-pixel/Cashland- \
  --ref main -f ref=main
```

### Option C — deploy hook (après B5)
```bash
gh workflow run deploy-retry.yml --repo noureddinem22-pixel/Cashland- --ref main
```

## 4. Plan de rollback (vérifié, non exécuté)

| Étape | Action | Vérification |
| --- | --- | --- |
| 1 | Identifier la dernière production saine (`8fe5a20`) | `/api/health` → `commit` |
| 2a | Rollback Vercel : promouvoir le déploiement `8fe5a20` | Dashboard Vercel → Deployments → Promote |
| 2b | ou rollback git : `git revert <commit>` puis push sur `main` | nouveau build Vercel |
| 3 | Vérifier `/api/health` (`status:"ok"`, commit attendu) | `curl --fail` |
| 4 | Vérifier le chat réel | `npm run smoke -- --base-url <url> --chat` |
| 5 | Vérifier `/api/billing/status` | plan connu |

Aucun rollback n'a été nécessaire : la production répond correctement.

## 5. Ce qui n'est pas déployé / non vérifiable ici

- Aucun déploiement n'a été déclenché depuis cette session (pas de secrets Vercel,
  pas de push autorisé).
- Staging : **INCONNU** (pas d'accès).
- Worker Cloudflare : **CONFIRMÉ indirectement** via `/api/health`, pas de
  déploiement Worker tenté.

## 6. Verdict

- **GO** : production live saine sur le code `8fe5a20` (Next 16.5.1).
- **BLOQUÉ** : lever le rate limit (B4) et configurer les secrets (B3/B5) avant
  tout nouveau déploiement piloté par CI.
- **PRÉPARÉ** : procédures Option A/B/C et rollback ci-dessus.
