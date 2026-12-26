# ROAS CLAIRE (`/roas`)

Calculateur public de rentabilité publicitaire. Il répond à une question que le ROAS
brut ne traite pas : **à partir de quel ROAS la campagne gagne de l'argent ?**

## Ce que l'outil calcule

Entrées communes à toutes les campagnes : devise, TVA, commission plateforme,
commission affiliation, frais de paiement (pourcentage et fixe par commande),
coût de livraison par commande.

Entrées par campagne : nom, budget publicitaire, chiffre d'affaires TTC, COGS,
nombre de commandes.

Pour chaque campagne :

| Indicateur | Formule |
| --- | --- |
| CA HT | CA TTC − TVA, TVA = CA TTC × taux ÷ (100 + taux) |
| Marge avant publicité | CA HT − COGS − livraison − commissions − frais de paiement |
| Profit | marge avant publicité − budget publicitaire |
| ROAS HT | CA HT ÷ budget publicitaire |
| ROAS TTC | CA TTC ÷ budget publicitaire |
| ROAS d'équilibre | CA HT ÷ marge avant publicité |
| ROI | profit ÷ budget publicitaire |
| CPA | budget publicitaire ÷ commandes |
| CPA maximal | marge avant publicité ÷ commandes |
| Panier moyen | CA TTC ÷ commandes |
| Taux de marge avant pub | marge avant publicité ÷ CA HT |

Les indicateurs globaux sont calculés sur les totaux, jamais comme une moyenne des
ROAS de campagne : une campagne à gros budget pèse davantage dans le ROAS consolidé.

### Pourquoi le ROAS HT et le ROAS TTC

Les régies affichent souvent un ROAS calculé sur le chiffre d'affaires brut. La TVA
collectée ne reste pas dans l'entreprise : elle ne doit pas servir à couvrir le
budget publicitaire. Le ROAS HT est l'indicateur de pilotage, le ROAS TTC sert
uniquement à comparer avec les tableaux de bord publicitaires.

### Arrondis et unités

Tous les montants sont calculés en unité mineure entière (`lib/billing/format.js`
fournit le diviseur) : XOF en unités entières, EUR/USD en centimes, KWD/TND en
millièmes. Les ratios sont arrondis à deux décimales, les montants par commande à
l'unité mineure.

## API

`GET /api/roas` documente les devises, les champs, la limite de campagnes et les
valeurs par défaut.

`POST /api/roas` accepte `{ "input": { ... } }` :

```json
{
  "input": {
    "currency": "EUR",
    "vatRatePct": 20,
    "platformFeePct": 5,
    "affiliateFeePct": 8,
    "paymentFeePct": 1.5,
    "paymentFeeFixed": 0.25,
    "shippingCostPerOrder": 4.9,
    "lines": [
      { "label": "TikTok", "adSpend": 600, "revenue": 1800, "cogs": 450, "orders": 60 }
    ]
  }
}
```

La route est same-origin, plafonne le corps à 64 KiB, renvoie
`Cache-Control: no-store` et des codes stables :
`ROAS_INVALID_INPUT`, `CROSS_ORIGIN_FORBIDDEN`, `INVALID_JSON`,
`REQUEST_TOO_LARGE`, `ROAS_FAILED`.

Codes de champ : `ROAS_FIELD_REQUIRED`, `ROAS_FIELD_INVALID`, `ROAS_FIELD_RANGE`,
`ROAS_CURRENCY_INVALID`, `ROAS_LINES_INVALID`, `ROAS_LINES_REQUIRED`,
`ROAS_LINES_TOO_MANY`.

## Alertes

| Code | Gravité | Sens |
| --- | --- | --- |
| `NO_AD_SPEND` | warn | ROAS non calculable |
| `BELOW_BREAKEVEN_ROAS` | high | ROAS sous le seuil d'équilibre |
| `NEGATIVE_PROFIT` | high | budget publicitaire supérieur à la marge |
| `THIN_MARGIN` | warn | marge avant pub sous 15 % du CA HT |
| `NO_ORDERS` | warn | CPA, panier et CPA maximal indisponibles |
| `CPA_ABOVE_BREAKEVEN` | warn | CPA au-dessus du CPA maximal |

## Export CSV

`buildRoasCsv(result)` produit un tableau `;` en UTF-8 avec BOM : une ligne par
campagne, une ligne `TOTAL`, la devise et le taux de TVA. Les cellules texte qui
commencent par `=`, `+`, `-`, `@`, une tabulation ou un retour chariot sont
préfixées par une apostrophe pour bloquer l'injection de formules.

## Limites assumées

- Taux de TVA français par défaut ; un taux libre est accepté (0 pour une activité
  hors TVA).
- Le COGS et la livraison sont saisis par campagne, pas par produit.
- Les remises, retours et impayés ne sont pas modélisés ici : `MARGE NETTE` les
  traite par commande.
- Ce n'est pas un conseil publicitaire : les résultats dépendent des données
  saisies et des règles de TVA applicables.

## Tests

`tests/roas-engine.test.js`, `tests/roas-route.test.js`, `tests/roas-page.test.js`
et `tests/e2e/tools.spec.js` couvrent les formules, les seuils, les codes d'erreur,
le CSV, le JSON-LD, le sitemap et le parcours navigateur.
