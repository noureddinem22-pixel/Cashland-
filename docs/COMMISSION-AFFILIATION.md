# COMMISSION AFFILIATION (`/commission-affiliation`)

Revenu réel d'un lien d'affiliation. Moteur pur : `lib/calc/specs.js`
(entrée `commission-affiliation`).

## Ce qu'il calcule

Entrées : prix du produit, taux de commission, taux de conversion visiteur →
vente, clics, taux de remboursement, objectif de revenu.

```
commission/vente      = prix × taux
commission nette      = commission/vente × (1 − remboursement)
ventes attendues      = clics × conversion
revenu attendu        = ventes × commission nette
EPC                   = revenu / clics
clics nécessaires     = ⌈ objectif / commission nette / conversion ⌉
```

## Règles et drapeaux

- L'EPC est stocké en centièmes d'unité mineure (`moneyFine`) : un gain de
  0,0049 € par clic reste lisible au lieu d'être arrondi à zéro.
- `NO_COMMISSION` : le taux de commission ne produit rien.
- `TARGET_UNREACHABLE` : la commission nette est nulle, l'objectif n'a pas de sens.
- Aucun taux de commission, de conversion ou de remboursement n'est supposé : les
  valeurs par défaut ne sont qu'un exemple.

## API

`POST /api/commission-affiliation` — même origine, corps ≤ 64 Ko, `no-store`,
mêmes codes stables que les autres calculateurs.

## Limites

Ne modélise ni les cookies (fenêtre d'attribution), ni les paliers de commission,
ni la fiscalité du revenu d'affiliation. Le taux de conversion est supposé
constant : un lien qui sature ou un média qui vieillit change ce chiffre.
