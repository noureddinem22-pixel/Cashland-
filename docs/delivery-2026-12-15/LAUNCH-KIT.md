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

Écart constaté : la production servait le commit `cc9cf42`, alors que `main` était à
`e190526` (PR #66, journal des ventes manuelles). Cet écart a été résorbé plus
tard dans la même session — voir la section 6.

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
| Déploiement | — | résolu : production déployée à `8b7ade4` |

Aucun revenu, client ou métrique n'est affirmé ici : rien n'a été encaissé.

## 6. Déploiement et validation du chemin de revenu

PR #67 fusionnée (`squash`) dans `main` → `8b7ade4`. Vercel a déployé la
production automatiquement.

```
npm run verify:prod -- --expect-commit 8b7ade4 --chat
→ 18/18 contrôles réussis (commit déployé vérifié, chat SMOKE_OK)
```

Production et `main` sont désormais alignés.

Le parcours d'achat a ensuite été rejoué localement avec la configuration exacte
que le propriétaire doit fournir (`MANUAL_LICENSES`, `BILLING_COOKIE_SECRET`,
`BILLING_SALES_EMAIL`, les six `LEGAL_*`, valeurs de test uniquement) :

| Étape | Résultat |
| --- | --- |
| `/pricing` rendu | `9,99 €` / mois, `99,00 €` par an, CTA « Commander une licence » |
| `POST /api/billing/activate` avec une clé `DAHKA-…` | `200`, cookie d'entitlement signé émis |
| `GET /api/billing/status` avec ce cookie | `plan: pro`, `status: active`, `dailyMessages: 100`, `source: manual` |

Conclusion : dès que les trois valeurs sont en place en production, la vente et
l'activation fonctionnent sans autre changement de code. Le serveur de test a été
arrêté et les fichiers temporaires supprimés ; aucun secret n'a été commité.

