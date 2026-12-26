# DAHKA FIN-LOG

Date : 2026-12-26. Périmètre : module `dahka-fin-log` du socle `Cashland-`
(`lib/apps/fin-log.js`), slug `/apps/dahka-fin-log`, action `ledger` de
`/api/apps`. Registre NEXUS : statut EN COURS.

## Ce que le module calcule

Fonction de calcul pure, sans persistance ni dates de facture : totaux
payé/ouvert/échoué en centimes, MRR (mensuel + annuel/12, factures payées
uniquement), ARR, marge, combustion nette, piste de trésorerie et taux
d'encaissement. Aucune conversion de devise n'est jamais inventée.

- Entrée : `invoices` (0 à 1 000, `{amountCents, currency?, status,
  interval?}`), `monthlyCostsEur` et `cashEur` optionnels. Une seule devise
  par grand livre : mélanger les devises est rejeté (`MIXED_CURRENCY`) ;
  devise par défaut EUR, code ISO à trois lettres validé.
- Marge et combustion nette uniquement en EUR (coûts et trésorerie sont
  déclarés en EUR) : hors EUR, `marginCents`, `marginPercent` et
  `netBurnCents` valent `null` avec l'avertissement `MARGIN_REQUIRES_EUR`.
- Piste de trésorerie sur combustion nette (coûts − MRR) : un grand livre
  rentable a `runwayMonths: null`, pas un nombre flatteur. Hors EUR, la
  piste divise la trésorerie par les seuls coûts EUR bruts, le revenu en
  autre devise n'étant pas converti ; depuis le 2026-12-26 ce cas est
  étiqueté `RUNWAY_GROSS_COSTS_ONLY` pour ne pas être lu comme une
  combustion nette. Alerte `LOW_RUNWAY` sous 6 mois.
- Arrondis : MRR/ARR/marge en centimes entiers ; une facture annuelle de
  100 centimes donne MRR 8 et ARR 100 (l'ARR n'est pas MRR arrondi × 12).
- Taux d'encaissement `null` quand rien n'a été facturé (pas 0 %), grand
  livre vide accepté. Avertissements : `FAILED_INVOICES`, `OPEN_INVOICES`,
  `NEGATIVE_MARGIN`, `MARGIN_REQUIRES_EUR`, `RUNWAY_GROSS_COSTS_ONLY`,
  `LOW_RUNWAY`.

## Preuves et limites (registre, 2026-12-26)

- Module branché sur `/api/apps` prouvé par exécution, tests dédiés et suite
  intégrée verts ; verrouillages dans `tests/finition-groupe-c.test.js`
  (piste hors EUR étiquetée, grand livre vide).
- Hébergement éclaté : `dahka-fin` en pause, `dahka-log` dormant, non
  revérifiés ; ne pas relancer sans décision.
- Fonction interne (recommandée) ou verticale publique : décision du
  propriétaire, hors périmètre technique. Aucun positionnement changé ici.

## Simulateur de flux financier (2026-12-26)

La page publique `/dahka-fin-log` embarque un simulateur interactif
100 % navigateur (`lib/fin-log/cashflow.js` + `copy.js` FR/EN/AR,
`app/dahka-fin-log/cashflow-client.js`) : pilotes Commerce Guardian
149 €/mois, conversion pilote → abonnement le mois suivant, répartition
des paliers 9/19/29 € (source unique `lib/commerce-guardian/tiers.js`),
ventes ProofFlow 49 €, coûts mensuels et trésorerie de départ. Sorties
mois par mois sur 12 mois : revenus pilotes/abonnements/ProofFlow, coûts,
flux net, trésorerie cumulée et piste de trésorerie. Chaque mois passe
par le moteur réel `computeLedger` (MRR, marge, combustion nette, piste) :
rentable en récurrent = piste sans limite (`null`), trésorerie épuisée
= piste 0.

C'est une **simulation d'hypothèses, pas un revenu réel** : revenus
prouvés DAHKA 0,00 €, mention affichée sur la page dans les trois
langues. Trois scénarios étiquetés hypothèses (prudent/central/ambitieux),
aucun désabonnement (hypothèse optimiste écrite), abonnés en valeur
attendue, hors taxes et frais de paiement. Aucune donnée envoyée : seul
le compteur agrégé `finlog_simulation` (allowlist funnel, sans cookie ni
IP, Do Not Track respecté) est émis à la première interaction. Liens vers
`/tarifs-commerce-guardian` et CTA devis consenti `/services#devis`.
Tests cas limites : `tests/finlog-cashflow.test.js` (0 vente, coûts >
revenus, conversion 0 % et 100 %, parts ≠ 100 % rejetées) et E2E dans
`tests/e2e/tools.spec.js`.
