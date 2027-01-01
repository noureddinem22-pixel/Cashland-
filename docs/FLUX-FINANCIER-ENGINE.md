# DAHKA FLUX FINANCIER — moteur de flux financier

Vue déterministe et unique du chemin de l'argent : quelles devises peuvent être
encaissées maintenant, par quel canal chaque application gagne, et ce qui bloque
le premier euro. Elle **fusionne** l'existant au lieu de le dupliquer :

- `lib/revenue/readiness.js` — état des voies de paiement, conformité, couverture.
- `lib/global-revenue-engine.js` — carte application → canal de monétisation.
- `lib/billing/coverage.js` + `lib/billing/pricing.js` — couverture des 34 devises
  du price book.

Le moteur est pur (`lib/revenue/flow.js`) : il ne lit que l'objet `env` qu'on lui
passe, n'émet aucun appel réseau et n'écrit rien. Le revenu prouvé y vaut `0` par
définition : c'est une vue de disponibilité, jamais une mesure de revenu.

## Statuts par devise

| Statut     | Sens                                                              |
| ---------- | ----------------------------------------------------------------- |
| `checkout` | prix fournisseur configuré : encaissable en ligne maintenant      |
| `manual`   | montant du price book + voie manuelle active : encaissable hors ligne |
| `prepared` | montant du price book présent, aucune voie de paiement active     |
| `blocked`  | aucun montant pour cette devise                                   |

`summary.revenuePath` vaut `checkout` dès qu'une devise l'est, sinon `manual`,
sinon `blocked`. Une devise `checkout` **ou** `manual` est `sellable`.

## Clé privée : contexte opérateur, jamais serveur

La clé privée Ed25519 des licences manuelles reste hors ligne. Le moteur accepte
`keyState` en paramètre optionnel :

- `keyState = null` (serveur) : la voie manuelle n'est **pas** dégradée, car le
  serveur ne détient pas la clé par conception.
- `keyState = { matches: false, ... }` (CLI, qui lit la clé hors ligne) : la voie
  manuelle passe en `prepared` et un blocage `MISSING_PRIVATE_KEY` (ou
  `PAIR_MISMATCH`) est remonté. C'est honnête : sans clé utilisable, l'opérateur
  ne peut pas émettre de licence.

## Applications

Chaque produit de `ENGINE_PRODUCTS` est relié à la condition qui rend son canal
réellement actif :

| Canal       | Condition `ready`                                   |
| ----------- | --------------------------------------------------- |
| `quote`     | `LEADS_WEBHOOK_URL` **et** identité légale (6 `LEGAL_*`) |
| `usage`     | idem `quote` (devis API B2B)                        |
| `freemium`  | `funnel.enforcement` (quota gratuit actif)          |
| `commission`| `CLIC_DINO_FEED_URL` (catalogue affilié)            |
| `licence`   | voie manuelle **ou** checkout prêt                  |

Sinon `prepared`. Aucun canal ne se déclare `ready` tant que sa condition n'est
pas remplie.

## Ligne de commande

```bash
npm run revenue:flow                      # toutes les devises
npm run revenue:flow -- --focus eur,usd,dzd
npm run revenue:flow -- --json            # sortie machine
npm run revenue:flow -- --strict          # exit 1 si aucune devise encaissable
npm run revenue:flow -- --private-key .secrets/manual-license-private.key
```

La commande fusionne le bloc `env` non secret de `vercel.json` via
`applyVercelEnv()` (les valeurs explicites de l'environnement gagnent), comme
`revenue:readiness` et `billing:preflight`.

## API opérateur

`GET /api/revenue/flow` renvoie le même instantané en JSON, en lecture seule,
`Cache-Control: no-store`. Elle est protégée par le même jeton bearer que
l'administration des leads (`LEADS_ADMIN_TOKEN` ou `ADMIN_API_TOKEN`, 16+
caractères) : elle révèle quelles voies de paiement et devises sont configurées.

- Jeton absent → `503 LEADS_ADMIN_NOT_CONFIGURED`.
- Jeton incorrect → `401 UNAUTHORIZED`.
- Sinon → `200` avec `summary`, `currencies` (34), `applications`, `blockers`,
  `fastestPath`. Le serveur passe `keyState = null` : aucune clé, aucun chemin de
  clé n'est exposé.

## Revenus mesurés

Le bloc `summary.provenRevenue` porte une **mesure**, pas une intention :

- `state: "measured"` — le registre de facturation a été lu et contient au moins
  un encaissement (ou un remboursement) ;
- `state: "empty"` — le registre a été lu, aucun encaissement enregistré ;
- `state: "unmeasured"` — le registre n'a pas pu être lu (`reason:
  REVENUE_STORE_NOT_CONFIGURED` ou `REVENUE_STORE_UNAVAILABLE`). On n'affiche
  alors **aucun** chiffre : un zéro ne doit pas passer pour un résultat mesuré.

`provenRevenueCents` ne porte une valeur que pour une devise unique mesurée ; un
registre multi-devises renvoie `null` et les montants restent séparés dans
`provenRevenue.currencies` (`paidMinor`, `refundedMinor`, `netMinor`, `netLabel`).
Aucune somme inter-devises, aucune conversion : `lib/revenue/measured.js` (pur) et
`lib/revenue/ledger.js` (lecture serveur fail-soft).

Un objectif (`npm run revenue:path -- --target …`) reste une **planification** :
il n'alimente jamais ce bloc.

### Revenu par marché

`flow.revenueByMarket` croise deux faits, et rien d'autre : ce qu'un marché peut
encaisser (statut `checkout`/`manual` de sa devise) et ce qu'il a encaissé (la
mesure du registre). Une vague du plan de lancement affiche donc
« 2/7 encaissables · 0 encaissent » ou « encaissement non mesuré », jamais
« 0 € » quand le registre n'a pas été lu.

- Une vague à plusieurs devises n'a **jamais** de total : `singleCurrencyNet`
  n'existe que si une seule devise encaisse (`netMinor` + `netLabel`).
- Une devise mesurée absente de toute vague finit dans `unmapped`, jamais
  silencieusement perdue.
- Moteur pur : `lib/revenue/by-market.js` ; consommé par `buildFinancialFlow`,
  `/api/revenue/flow`, `npm run revenue:flow` et `/nexus-control-tower`.

## Limites

- Ce n'est pas une prévision : aucun montant, aucun délai promis.
- Les montants viennent du price book et sont formatés dans l'unité mineure
  exacte de la devise (`formatAmount`), jamais divisés par 100 en dur.
- Les blocages disent **qui** agit (`owner`) et **quel geste** fait avancer ; ils
  ne remplacent pas la décision du propriétaire.

## Tests

- `tests/revenue-flow.test.js` — moteur pur : environnement vide, voie manuelle
  active, clé opérateur manquante, paire Ed25519 valide, checkout mono-devise,
  unités mineures KWD, carte des applications, chemin le plus court.
- `tests/revenue-flow-route.test.js` — gating admin (503/401/200), `no-store`, et
  absence de fuite du chemin de clé.

## Activer l'encaissement (outils)

### Voie manuelle (déjà live en production) — preuve de bout en bout

`tests/billing-manual-activation.test.js` prouve le rail réel : une clé Ed25519
(`DAHKA2-…`) émise avec la clé privée active Pro via `POST /api/billing/activate`,
pose le cookie `dahka_manual_license`, et `GET /api/billing/license` la relit. Une
clé expirée ou étrangère est rejetée (`INVALID_LICENSE`). C'est le chemin du
premier euro : `npm run license:issue -- --invoice --amount <cents> --email <buyer>`
avec la clé privée hors ligne, puis la clé est envoyée au client.

### Voie en ligne 34 devises — une commande

`npm run billing:rollout -- --provider polar` (ou `stripe`) :

- sans jeton (`POLAR_ACCESS_TOKEN` / `STRIPE_SECRET_KEY`) : imprime exactement la
  commande à lancer, sans rien inventer (`--strict` sort en 1) ;
- avec le jeton : exécute `polar:setup --all --apply` (ou
  `stripe:setup --currencies=… --apply`) puis `billing:preflight --check-provider`.

Le planificateur pur est `lib/billing/rollout.js` (testé).

### Pages de paiement sans API — `payment:links`

`npm run payment:links -- --set EUR=https://… --set USD=https://…` valide les URL
(HTTPS obligatoire, devise du price book, hôte connu signalé) et imprime le bloc
`MANUAL_ORDER_URL[_<CUR>]` à coller dans Vercel. Aucun appel fournisseur : le
propriétaire crée le lien Stripe/PayPal/Revolut/Wise/Shopify dans son dashboard.
Validateur : `lib/billing/payment-links.js` (testé).
