# COD RENTABLE (`/cod`)

Rentabilité d'une commande en paiement à la livraison. Moteur pur :
`lib/calc/specs.js` (entrée `cod`).

## Ce qu'il calcule

Entrées : prix encaissé à la livraison, taux de confirmation, coût produit, frais
d'expédition, coût d'un colis retourné, frais transporteur/COD en % encaissé.

Avec `c` le taux de confirmation, `P` le prix, `f` les frais, `Cp` le coût produit,
`Ce` l'expédition, `Cr` le retour :

```
profit/colis expédié = c × P × (1 − f) − Cp − Ce − (1 − c) × Cr
taux de confirmation à l'équilibre = (Cp + Ce + Cr) / (P × (1 − f) + Cr)
```

Sorties : profit par colis expédié, profit par colis livré, encaissé / coût /
profit pour 100 colis expédiés, et le taux de confirmation à l'équilibre.

## Règles et drapeaux

- `PROFIT_NEGATIVE` : le profit par colis expédié est négatif.
- `BELOW_BREAKEVEN_CONFIRMATION` : le taux saisi est sous le seuil ; augmenter le
  volume ne rend pas rentable un colis qui perd de l'argent.
- `NO_REVENUE` : `P × (1 − f) + Cr ≤ 0`, aucun taux ne rend l'opération rentable.
- Le coût d'un colis retourné est compté à chaque colis non confirmé : c'est une
  hypothèse conservatrice, à ajuster si le transporteur ne facture pas le retour.

## API

`POST /api/cod` — même origine, corps ≤ 64 Ko, `no-store`, codes identiques aux
autres calculateurs (`CALC_INVALID_INPUT`, `CROSS_ORIGIN_FORBIDDEN`, ...).

## Limites

Ne modélise pas la relance téléphonique, le coût du centre d'appel, ni la casse.
Devise par défaut DZD car le COD est le canal dominant au Maghreb ; toute devise
de la liste reste sélectionnable, sans conversion.
