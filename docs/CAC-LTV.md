# CAC / LTV (`/cac-ltv`)

Combien on peut payer pour acquérir un client. Moteur pur : `lib/calc/specs.js`
(entrée `cac-ltv`).

## Ce qu'il calcule

Entrées : panier moyen, marge nette par commande, commandes par client, coût
d'acquisition d'un client (CAC).

```
marge/commande  = panier × marge
LTV (marge)     = marge/commande × commandes par client
ratio           = LTV / CAC
payback         = ⌈ CAC / marge par commande ⌉
CAC plafond     = LTV / 3
```

## Règles et drapeaux

- La LTV est calculée **sur la marge**, jamais sur le chiffre d'affaires : une
  LTV sur le CA gonfle le ratio et fait acheter des clients qui ne rapportent rien.
- `CAC_ABOVE_LTV` : ratio < 1, chaque acquisition détruit de la marge.
- `LTV_RATIO_THIN` : ratio < 3, rentable mais peu de marge d'erreur. 3:1 est une
  convention de planification, pas une loi — l'outil affiche le plafond qu'elle
  implique et laisse juger.
- `NO_MARGIN` : marge par commande nulle, aucun client ne rembourse son acquisition.
- CAC à 0 : le ratio vaut `null` (pas de division par zéro), le payback vaut 0.

## API

`POST /api/cac-ltv` — même origine, corps ≤ 64 Ko, `no-store`, mêmes codes
stables que les autres calculateurs.

## Limites

Suppose un client moyen stable et ignore l'actualisation (un euro encaissé dans
deux ans vaut moins). Ne remplace pas une cohorte réelle.
