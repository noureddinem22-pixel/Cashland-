# Chemin de revenus — objectif chiffré, techniques réelles

`npm run revenue:path` transforme un objectif annuel en **unités à vendre par
canal**, en lisant le price book (`lib/billing/pricing.js`) et les offres de
prestation (`lib/services/offers.js`). Il ne promet pas de revenu : il dit ce que
l'objectif implique, et ce que le dépôt peut réellement encaisser aujourd'hui.

```bash
npm run revenue:path -- --target 1000000
npm run revenue:path -- --target 1000000 --currency usd --mix pro-yearly=0.6,business=0.4
npm run revenue:path -- --json --target 1000000 > plan.json
npm run revenue:path -- --strict --target 1000000   # sort 1 si aucune voie d'encaissement n'est prête
```

Moteur pur : `lib/revenue/path.js`. CLI : `scripts/revenue-path.mjs`. Tests :
`tests/revenue-path.test.js`. Aucun appel réseau, aucune écriture, aucune
conversion de devise inventée, `provenRevenueMinor: null` par construction : un
objectif n'est pas une mesure, et `npm run revenue:flow` est la seule vue qui
lise le registre de facturation.

## 1. Ce que « un million » veut dire en volume

`--target` est en **unités majeures** de la devise (1 000 000 = 1 M€). Un revenu
annuel de 1 M€ exige, avec les prix réels du dépôt :

| Canal                                   |   Prix réel |   Unités pour 1 M€ |
| --------------------------------------- | ----------: | -----------------: |
| Pro annuel                              |        99 € | 10 102 abonnements |
| Pro mensuel (annualisé)                 | 119,88 €/an |  8 342 abonnements |
| Maintenance (annualisée)                |    588 €/an |     1 701 contrats |
| Contrat Business (hypothèse 199 €/mois) |  2 388 €/an |       419 contrats |
| Site web                                |       490 € |      2 041 projets |
| Automatisation                          |       149 € |      6 712 projets |

Avec le mix par défaut (35 % Pro annuel, 15 % Pro mensuel, 15 % Business, 15 %
site web, 10 % automatisation, 10 % maintenance), la commande affiche environ
**3 536 abonnements + 1 252 abonnements + 63 contrats + 1 150 projets**. Ce n'est
pas un pronostic : c'est la division de la cible par des prix qui existent.

Deux conséquences que le rapport affiche explicitement :

- le ponctuel (site, automatisation) doit être **revendu l'an prochain** ; seul
  le récurrent se répète ;
- à 3 000 visiteurs/mois et 1 % de conversion, la cible demande des décennies.
  Le levier n'est donc pas le prix, c'est le **volume de trafic** ou le **panier
  moyen** (prestations, B2B).

## 2. Les techniques, avec leur statut réel

Le rapport liste neuf techniques et calcule leur statut depuis l'environnement
(plus `vercel.json`), jamais depuis une intention.

| Technique                         | Statut quand c'est prêt                              | Ce qui la bloque                                 |
| --------------------------------- | ---------------------------------------------------- | ------------------------------------------------ |
| Prestations (49–490 €, 49 €/mois) | les six `LEGAL_*` sont posés                         | `LEGAL_NOT_CONFIGURED`                           |
| Licence Pro manuelle (Ed25519)    | `MANUAL_LICENSES` + clé publique + canal de commande | `LEGAL_NOT_CONFIGURED`, `PAYMENT_PATH_NOT_READY` |
| Paiement en ligne (Stripe/Polar)  | `billing:preflight -- --check-provider` passe        | `PAYMENT_PATH_NOT_READY`                         |
| Prépaie annuel                    | un prix annuel + une voie de paiement                | `PAYMENT_PATH_NOT_READY`                         |
| Business/Enterprise négocié       | licence manuelle + légal                             | `LEGAL_NOT_CONFIGURED`                           |
| Commande WhatsApp                 | `BILLING_WHATSAPP_NUMBER` valide                     | `WHATSAPP_NOT_CONFIGURED`                        |
| Quota gratuit → relance Pro       | `BILLING_ENFORCEMENT=true` et paiement ouvert        | `ENFORCEMENT_DISABLED`                           |
| Relance impayés / winback         | `EMAILS_ENABLED` + webhook + expéditeur              | `EMAILS_DISABLED`                                |
| Catalogue affilié                 | `CLIC_DINO_FEED_URL` et un programme signé           | `FEED_NOT_CONFIGURED`                            |

Règle appliquée par le moteur : une technique qui **encaisse** n'est `ready` que
si l'identité légale est posée. Le code peut émettre une clé sans les `LEGAL_*`,
mais `billing:preflight` bloque un lancement sans elles : vendre avant serait un
risque de conformité, pas une performance commerciale.

## 3. Ordre d'exécution

1. **Encaisser** : poser les six `LEGAL_*`, garder `MANUAL_LICENSES=true` et la
   clé Ed25519 publique dans `vercel.json`, vérifier avec
   `npm run license:doctor -- --private-key .secrets/manual-license-private.key`.
2. **Rendre la commande évidente** : `MANUAL_ORDER_URL` (page de paiement
   existante, https) et `BILLING_WHATSAPP_NUMBER`. Ce sont deux variables, pas un
   chantier.
3. **Monter le panier moyen** : `/services` (devis) et Business/Enterprise
   (`npm run license:issue -- --plan business --days 365`). Un site à 490 € vaut
   49 mois de Pro.
4. **Passer à l'échelle** : `npm run billing:rollout -- --provider polar --apply`
   puis `npm run billing:preflight -- --check-provider`, pour encaisser sans
   intervention.
5. **Protéger le revenu** : `EMAILS_ENABLED` + `EMAIL_WEBHOOK_URL` + `EMAIL_FROM`
   (`docs/DUNNING.md`) et prépaie annuel en CTA principal.
6. **Ajouter un flux** : le catalogue affilié seulement quand `CLIC_DINO_FEED_URL`
   et un programme partenaire existent.

## 4. Hypothèses du calcul (modifiables)

| Option         |             Défaut | Sens                                               |
| -------------- | -----------------: | -------------------------------------------------- |
| `--target`     |          `1000000` | objectif annuel, en unités majeures                |
| `--currency`   |              `eur` | devise du price book utilisée                      |
| `--mix`        | voir `DEFAULT_MIX` | part de la cible par canal                         |
| `--deal`       |              `199` | panier Business mensuel (aucun prix au price book) |
| `--conversion` |             `0.01` | visiteurs → clients self-serve                     |
| `--close`      |             `0.25` | devis → contrat signé                              |
| `--visitors`   |             `3000` | visiteurs par mois                                 |
| `--capacity`   |                `4` | projets de prestation livrables par mois           |

Les prestations ne sont chiffrées qu'en **EUR, USD et DZD** : dans une autre
devise le canal est exclu avec un avertissement, parce qu'aucun taux de change
n'est inventé.

## 5. Garde-fous

- Aucun revenu, client, commission ou marge mesuré n'est affiché.
- Aucun prix n'est créé : tout vient du price book ou de `--deal`, étiqueté
  « hypothèse ».
- Aucune devise n'est convertie.
- Un statut `blocked` reste `blocked` tant que la dépendance externe manque.

Ce document décrit un outil de planification. Le revenu prouvé reste dans le
registre (`invoice_ledger`) et dans `npm run finance:report`.
