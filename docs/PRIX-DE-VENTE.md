# PRIX DE VENTE (`/prix-de-vente`)

Calculateur de prix de vente à partir d'une marge nette visée. Moteur pur :
`lib/calc/specs.js` (entrée `prix-de-vente`), exécuté par `lib/calc/engine.js`.
Interface partagée : `app/calc/calculator-page.js` + `app/calc/calculator-client.js`.

## Ce qu'il calcule

Entrées : coût d'achat (unitaire), livraison payée par le vendeur, frais de
plateforme en % du prix TTC, TVA en %, marge nette visée en % du prix HT.

Soit `C` le coût total (achat + livraison), `f` les frais, `v` la TVA, `m` la
marge visée. La marge nette porte sur le prix HT `P/(1+v)` et doit payer les frais
(assujettis au prix TTC) puis le coût :

```
P/(1+v) × (1 − m) = f × P + C
P = C / ( (1 − m)/(1 + v) − f )
```

Le prix n'existe que si `(1 − m)/(1 + v) > f`. Sinon l'outil renvoie `null` et le
drapeau `UNIT_ECONOMICS_IMPOSSIBLE` au lieu d'un nombre inventé.

Sorties : prix TTC, prix HT, TVA contenue, frais, marge nette, prix à l'équilibre,
taux de marge (sur le coût) et taux de marque (sur le prix HT).

## Règles et drapeaux

- Montants en unité mineure entière de la devise (`currencyDivisor`), donc KWD/BHD
  à trois décimales et XOF sans décimale sont exacts.
- `FEES_ABOVE_REVENUE` : `f ≥ 1/(1+v)`, aucun prix ne peut couvrir le coût.
- `UNIT_ECONOMICS_IMPOSSIBLE` : la marge visée est inatteignable avec ces frais ;
  le prix à l'équilibre reste affiché car il existe encore.
- Aucune conversion de devise, aucun taux de TVA imposé (20 % est un exemple).

## API

`POST /api/prix-de-vente` — même origine, corps ≤ 64 Ko, `Cache-Control: no-store`.
Codes : `CALC_INVALID_INPUT` (400, avec `fields`), `CROSS_ORIGIN_FORBIDDEN` (403),
`REQUEST_TOO_LARGE` (413), `INVALID_JSON` (400), `CALC_FAILED` (500).
`GET /api/prix-de-vente` renvoie la description des champs et des sorties.

## Limites

Aide au calcul, pas un conseil comptable ou fiscal. Les frais sont supposés
proportionnels au prix TTC : un frais fixe par commande doit être ajouté au coût.
Pas de gestion de paliers, de remises volume ni de coût d'acquisition.
