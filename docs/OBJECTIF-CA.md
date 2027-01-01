# OBJECTIF CA (`/objectif-ca`)

Traduit un objectif de chiffre d'affaires mensuel en volume réellement
nécessaire. Moteur pur : `lib/calc/specs.js` (entrée `objectif-ca`).

## Ce qu'il calcule

Entrées : objectif de CA mensuel, panier moyen, marge nette, taux de conversion
visiteur → vente, coût par clic payé.

```
ventes/mois    = objectif / panier moyen
visites/mois   = ventes / (conversion / 100)
marge/mois     = objectif × marge
budget pub     = visites × CPC
CPC maximum    = marge/mois / visites        (au-delà : l'objectif coûte)
CAC plafond    = marge/mois / ventes
```

## Règles et drapeaux

- `TARGET_UNREACHABLE` : panier moyen ou conversion à zéro ; toutes les sorties
  valent `null` plutôt qu'une division par zéro.
- `CPC_ABOVE_MARGIN` : le CPC saisi coûte plus que la marge produite par visite.
  Le volume n'y change rien : le plan publicitaire perd de l'argent.
- Le CPC maximum est stocké en centièmes d'unité mineure (`moneyFine`) : un
  plafond de 0,2205 € reste lisible.
- Aucun taux de conversion « normal » n'est supposé : 1,5 % est un exemple.

## API

`POST /api/objectif-ca` — même origine, corps ≤ 64 Ko, `no-store`, codes stables
`CALC_INVALID_INPUT` (avec `fields`), `CROSS_ORIGIN_FORBIDDEN`, ...

## Limites

Suppose un panier moyen et une conversion constants, aucune saisonnalité, aucun
coût fixe. Le budget publicitaire affiché est un coût théorique : il ne remplace
pas un relevé de campagne.
