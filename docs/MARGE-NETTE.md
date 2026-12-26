# MARGE NETTE — calculateur de marge nette par commande

Date : 2026-12-26. Périmètre : `Cashland-` (`dahka-chatbot@1.3.0`).

MARGE NETTE est le calculateur public de rentabilité unitaire : il répond à la
question « combien reste-t-il vraiment sur une commande ? » pour une offre
e-commerce ou affiliée (TikTok Shop, boutique + Stripe, affiliation seule).

- Page : `/marge`
- API : `/api/margin` (`GET` documente les champs, `POST` calcule)
- Logique : `lib/margin/engine.js` (pure, déterministe, sans réseau ni stockage)
- Copie : `lib/margin/copy.js` (FR, EN, AR ; `dz` réutilise l'arabe)
- Tests : `tests/margin-engine.test.js`, `tests/margin-route.test.js`,
  `tests/margin-page.test.js`

## Ce que le calcul produit

Par commande : montant encaissé TTC, TVA collectée, chiffre d'affaires HT,
commissions (plateforme, affilié, paiement), coût produit, livraison, publicité,
coût attendu des retours, marge livrée et marge attendue (retours inclus), taux
de marge sur CA HT.

Seuils de décision : coût publicitaire maximal (CPA d'équilibre), prix de vente
plancher TTC, remise maximale, prix nécessaire pour atteindre la marge cible.

Projection mensuelle : marge attendue, CA HT et budget publicitaire pour le
nombre de commandes saisi.

Drapeaux : `NEGATIVE_MARGIN`, `THIN_MARGIN` (< 10 %), `HIGH_RETURNS` (≥ 15 %),
`ADS_ABOVE_BREAKEVEN`, `FEES_ABOVE_REVENUE`, `BELOW_TARGET`.

## Modèle de calcul

Tous les montants internes sont des entiers dans l'unité mineure exacte de la
devise (`currencyDivisor` de `lib/billing/format.js` : 1 pour XOF, 100 pour EUR,
1000 pour KWD/TND). Les pourcentages sont saisis en points (20 = 20 %).

```text
encaissé        = prix + livraison facturée
TVA             = encaissé × taux TVA / (100 + taux TVA)
CA HT           = encaissé − TVA
commission      = encaissé × taux / 100 (plateforme, affilié, paiement %)
frais paiement  = commission paiement + frais fixes
coût retour     = taux retour × (publicité + 2 × livraison payée)
marge livrée    = CA HT − commissions − paiement − produit − livraison − publicité
marge attendue  = marge livrée − coût retour
CPA max         = (marge hors publicité − 2 × taux retour × livraison) / (1 + taux retour)
prix plancher   = coûts fixes / (1 − part TVA − part commissions) − livraison facturée
prix cible      = coûts fixes / ((1 − part TVA)(1 − marge cible) − part commissions) − livraison facturée
remise max      = 1 − prix plancher / prix (bornée à 0 et arrondie vers le bas)
```

Les divisions par zéro sont fermées : si `1 − part TVA − part commissions ≤ 0`,
`priceReachable` vaut `false`, les seuils de prix sont `null` et le drapeau
`FEES_ABOVE_REVENUE` explique la situation au lieu d'afficher un nombre faux.

## Hypothèses et limites

- Prix et livraison facturée sont traités comme TTC ; la TVA est extraite du
  montant encaissé (pas ajoutée).
- Les commissions plateforme et affilié portent sur le montant TTC encaissé.
- Un retour est modélisé par : publicité perdue, frais de paiement non
  remboursés et deux trajets de livraison ; la marchandise est supposée
  revendable. C'est une hypothèse explicite, pas une vérité comptable.
- Aucune conversion de devise : le calcul reste dans la devise choisie.
- Aucun envoi réseau côté navigateur : le calcul est local. L'API existe pour
  l'automatisation, elle applique le même moteur.
- Ce n'est pas un conseil comptable ou fiscal, ni un export de comptabilité.

## Sécurité et conventions

- `/api/margin` est same-origin (`isSameOrigin`), limité à 16 Ko
  (`readJsonBody`), renvoie `Cache-Control: no-store` et des codes stables
  (`INVALID_JSON`, `REQUEST_TOO_LARGE`, `CROSS_ORIGIN_FORBIDDEN`,
  `MARGIN_INVALID_INPUT`, `MARGIN_FAILED`).
- Le client n'appelle aucune API externe, ne contient aucun secret et recalcule
  à chaque frappe : la page reste utilisable hors ligne après chargement.
- `app_view` est émis avec `app: "marge-nette"`, `category: "finance"`.

## SEO et découverte

- Le hub `/outils` (`lib/tools/registry.js`) liste MARGE NETTE et TVA CLAIRE
  avec un `ItemList` JSON-LD ; il est dans le sitemap et robots.

- `/marge` est indexable, déclarée dans `app/sitemap.js` et autorisée dans
  `app/robots.js`.
- `buildMarginJsonLd` (`lib/marketing/structured-data.js`) émet une
  `WebPage`, une `SoftwareApplication` gratuite (aucune note ni avis inventé) et
  un fil d'Ariane.
- Un bandeau et un lien de pied de page pointent depuis `/services`.

## Ajouter une devise, un preset ou une langue

1. Devise : ajouter le code ISO dans `MARGIN_CURRENCIES`
   (`lib/margin/engine.js`). Le formatage suit `currencyDecimals`.
2. Preset : ajouter une entrée dans `MARGIN_PRESETS` et ses libellés dans
   `MARGIN_COPY` (`fr`, `en`, `ar`).
3. Langue : ajouter un bloc complet dans `MARGIN_COPY`. La parité de clés est
   imposée par `tests/margin-page.test.js`, donc les trois langues doivent
   exposer exactement la même structure.

## Vérifications

```bash
node --test tests/margin-engine.test.js tests/margin-route.test.js tests/margin-page.test.js
npm test
npm run lint
npm run build
```
