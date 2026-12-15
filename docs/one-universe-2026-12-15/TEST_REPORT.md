# TEST_REPORT — Résultats de tests reproductibles

Date : 2026-12-15. Cible : `Cashland-` @ `ece557e` (Node v24.22.3, npm 12.2.2).

## 1. Tests unitaires / intégration (`npm test`)

```
ℹ tests 480
ℹ suites 0
ℹ pass 478
ℹ fail 0
ℹ cancelled 0
ℹ skipped 2
ℹ todo 0
ℹ duration_ms ~2342
```

- Les **2 tests skippés** sont des tests d'intégration PostgreSQL, volontairement désactivés sans base :
  - `tests/integration/ai-core-rls.test.js` — nécessite `DATABASE_URL` ou `PG*`.
  - `tests/integration/accounts-migration.test.js` — idem.
- **67 fichiers de test** couvrent chat, billing (Stripe/Polar/manuel), AI Core, accounts, analytics, i18n, marketing, SEO, sécurité.

## 2. Couverture (`npm run test:coverage`)

| Métrique | Résultat | Seuil | Verdict |
| --- | --- | --- | --- |
| Lignes | 94,41 % | 70 % | PASS |
| Branches | 83,63 % | 60 % | PASS |
| Fonctions | 93,65 % | 70 % | PASS |

## 3. Build de production (`npm run build`)

- **Succès**, 40 routes générées (18 routes API + pages marketing/legal/pricing/produits + robots/sitemap/manifest/icônes).
- Aucun warning ni erreur détecté dans la sortie.
- Type-check inclus (Next build).

## 4. Lint & audits

| Commande | Résultat |
| --- | --- |
| `npm run lint` | exit 0 |
| `npm run scan:secrets` | aucun credential codé en dur |
| `npm run audit:repo` | 16/16 PASS |
| `npm run check:env` | OK |
| `npm audit --audit-level=high` | 0 vulnérabilité |

## 5. Preflight billing

`npm run billing:preflight` → **BLOCKED** :
- `BILLING_DISABLED` (attendu : billing off par défaut)
- `ENTITLEMENT_SECRET_MISSING`
- `LEGAL_NOT_CONFIGURED`
- Warnings : Upstash absent (cap Pro dégrade ouvert), sales email vide, emails off, TVA auto off.

> Ce BLOCKED est le comportement **voulu** (fail-closed). Il devient un GO quand les variables sont fournies.

## 6. Vérifications production (lecture seule)

- `GET https://dahka-chatbot-repaired.vercel.app/api/health` → `200`, `status=ok`, `ready=true`, `commit=ece557ec…` (= HEAD local), `engine=cloudflare-workers-ai`, `rateLimiterConfigured=true`, `inference=not_probed`.
- `robots.txt` → `Allow: /`, `Disallow: /api/`.
- `/` → `<meta name="robots" content="index, follow">`, canonical présent.
- `/pricing` → `200`.

## 7. Tests NON exécutés (et pourquoi)

| Suite | Raison |
| --- | --- |
| `npm run test:e2e` (Playwright) | Non exécuté en local (navigateurs absents du sandbox) ; **exécuté avec succès en CI sur PR #60** (voir §7ter). |
| `npm run test:rls` | Pas de `DATABASE_URL`/PG accessible. |
| Smoke chat live (`--chat`) | Volontairement omis pour ne pas consommer le quota Worker ; `inference=not_probed`. |
| Tests `-nexus-v4.` | Exécutés cette session via `ci-local.mjs` — voir §7bis (76/76). |

## 7bis. NEXUS (`-nexus-v4.`) — exécuté pour la première fois

Dépôt cloné (HEAD `05f5e4b`), suite locale `node scripts/ci-local.mjs` (mêmes scripts que les workflows, sans réseau ni provider) :

- **76 checks passés, 0 échec, 54 fichiers de syntaxe** (exit 0).
- 19 workflows GitHub Actions, 19 scripts `test-*.mjs`.
- Build catalogue + `validate-catalog` + `validate-international-offers` → OK.
- Catalogue public : **0 offre approuvée** (`offers:[]`) — conforme (aucune offre ne passe les 11 portes de publication).
- Scan secrets (motifs haute confiance : `sk_live_`, `AKIA…`, clés privées, `ghp_`) sur fichiers suivis → **aucun secret** ; aucun `.env` suivi.
- Limites : `recovery/` (Bun/TS) non vérifié ; aucun appel provider, aucun déploiement.

> Les runners GitHub de ce dépôt privé ne sont pas alloués (cf. `docs/ci-local.md`) ; ce passage local est une preuve de revue, pas un run CI vert.

## 7ter. CI GitHub sur la PR #60 (branche `docs/one-universe-engineering-2026-12-15`)

Checks sur le commit `cc9f6ee` :

| Check | Statut |
| --- | --- |
| `test` | ✅ success |
| `e2e` (Playwright) | ✅ success |
| `analyze (javascript-typescript)` (CodeQL) | ✅ success |
| `CodeQL` | ✅ success |
| `smoke` | ⏭️ skipped (live worker smoke = push/dispatch uniquement, jamais sur PR) |

→ La PR est **mergeable** (10 fichiers, +648/−0). Le trou E2E local est couvert par la CI.

## 8. Conclusion tests

**Suite verte et reproductible** pour le périmètre `Cashland-`. Les seuls trous (E2E navigateur, RLS/DB) sont documentés et relèvent de l'environnement, pas d'un bug.
