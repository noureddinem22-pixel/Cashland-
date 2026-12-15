# Launch kit — preuves mesurées

Date : 2026-12-15 22:50 UTC. Agent : OpenHands, pour `noureddinem22-pixel`.
Mode : vérification réelle + documentation. Aucun paiement, aucun déploiement,
aucun secret commité.

## 1. État du code

| Contrôle | Commande | Résultat |
| --- | --- | --- |
| Installation | `npm ci` | exit 0, 0 vulnérabilité |
| Tests | `npm test` | **530 tests, 528 pass, 0 fail, 2 skip** (PostgreSQL absent) |
| Lint | `npm run lint` | propre |
| Build | `npm run build` | succès, toutes les routes compilées |

Les 2 tests ignorés sont les suites d'intégration PostgreSQL
(`accounts-migration`, `ai-core-rls`), qui exigent `DATABASE_URL`. Ce n'est pas
une régression : elles passent avec une base, comme documenté dans
`docs/TESTING-WITH-POSTGRES.md`.

## 2. Production

`npm run verify:prod -- --chat` → **17/17 contrôles réussis** sur
`https://dahka-chatbot-repaired.vercel.app`, dont un aller-retour chat réel
(`SMOKE_OK`).

```
PASS  santé: HTTP 200, ready=true
PASS  worker: engine=cloudflare-workers-ai, limiter=true
PASS  tarifs FR / EN / AR (dir=rtl)
PASS  facturation: HTTP 200, plan=free
PASS  chat: HTTP 200, réponse=SMOKE_OK
```

Écart constaté : la production sert le commit `cc9cf42`, alors que `main` est à
`e190526` (PR #66, journal des ventes manuelles). Le prochain déploiement depuis
`main` résorbe l'écart. Aucun déploiement n'a été forcé ici : l'environnement
n'a ni `VERCEL_TOKEN`, ni `VERCEL_ORG_ID`, ni `VERCEL_PROJECT_ID`.

## 3. Chemin de revenu le plus rapide — validé

Licence manuelle testée sur le code réel, avec un secret jetable généré en
mémoire (jamais écrit sur disque) :

| Cas | Résultat |
| --- | --- |
| Clé valide | `{plan:"pro", expiresAt:…}` |
| Mauvais secret | `null` |
| Clé altérée | `null` |
| Clé expirée | `null` |
| CLI `npm run license:issue` | clé `DAHKA-…` (121 caractères) émise |

Conclusion : le seul blocage restant pour vendre est la configuration
propriétaire (identité légale, secret, adresse de vente), pas le code.

## 4. Ce qui a été livré

- `docs/REVENUE-FIRST-EURO-48H.md` — runbook ordonné T+0 → T+48 h avec portes de
  vérification et erreurs fréquentes.
- `.env.example` — IDs produit Polar par devise documentés.
- `AGENTS.md` — pointeur vers le runbook.

## 5. Ce qui reste bloqué côté propriétaire

| Blocage | Variable / action | Conséquence |
| --- | --- | --- |
| Identité légale | 6 × `LEGAL_*` | pages légales 404, vente illégale |
| Secret d'entitlement | `BILLING_COOKIE_SECRET` | aucune clé ne peut être émise |
| Adresse de vente | `BILLING_SALES_EMAIL` | pas de contact commercial |
| Compte marchand | Polar (Algérie) | pas d'encaissement automatisé |
| Stock | boutique Clic Dino HTTP 402 | catalogue non publiable |
| Déploiement | `VERCEL_TOKEN` ou merge sur `main` | production en retard d'un commit |

Aucun revenu, client ou métrique n'est affirmé ici : rien n'a été encaissé.
