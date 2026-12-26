# TVA CLAIRE — calculateur de TVA HT / TTC et facture multi-taux

Date : 2026-12-26. Périmètre : `Cashland-` (`dahka-chatbot@1.3.0`).

TVA CLAIRE est le calculateur public de TVA française : conversion HT ↔ TTC,
vérification du montant de TVA et facture multi-lignes ventilée par taux pour
préparer une déclaration.

- Page : `/tva`
- API : `/api/tva` (`GET` documente l'API, `POST` calcule)
- Moteur : `lib/vat/engine.js` (pur, déterministe, sans réseau ni stockage)
- Copie et FAQ : `lib/vat/copy.js` (FR, EN, AR ; `dz` réutilise l'arabe)
- Tests : `tests/vat-engine.test.js`, `tests/vat-route.test.js`,
  `tests/vat-page.test.js`

## Fonctionnalités

1. Conversion rapide : montant saisi en HT ou TTC, taux 20 %, 10 %, 5,5 %,
   2,1 % ou taux libre, devises 0/2/3 décimales.
2. Facture multi-lignes (50 lignes max) : désignation, quantité, prix unitaire,
   saisie HT ou TTC, taux par ligne.
3. Ventilation par taux : HT, TVA et TTC par taux, triés du plus élevé au plus
   bas, comme sur une déclaration de TVA.
4. Deux modes d'arrondi : par ligne (`line`) ou sur le total (`total`).
5. Copie du résumé et export CSV (BOM UTF-8, séparateur `;`, protection contre
   l'injection de formules).
6. FAQ visible (6 questions) et `FAQPage` JSON-LD pour les résultats enrichis.

## Formules

Les montants internes sont des entiers dans l'unité mineure de la devise
(`currencyDivisor` : 1 pour XOF, 100 pour EUR, 1000 pour KWD/TND). Les taux sont
saisis en points (20 = 20 %).

```text
TVA (depuis HT)  = arrondi(HT × taux)
TTC              = HT + TVA

HT (depuis TTC)  = arrondi(TTC / (1 + taux))
TVA              = TTC − HT
```

Arrondi par ligne : chaque ligne est arrondie (HT, TVA, TTC) puis les totaux
sont les sommes des lignes. Arrondi sur le total : les HT et TVA non arrondis
sont additionnés par taux, puis arrondis une seule fois ; le TTC d'un taux est
`HT + TVA`. Les deux modes peuvent différer de quelques centimes, ce qui est
affiché et expliqué dans l'interface.

Contrainte fermée : `TTC − HT = TVA` et `Σ taux = totaux` sont garantis dans
les deux modes. Aucun taux négatif, `0 ≤ taux ≤ 99,99`, `0 ≤ quantité ≤ 10^6`,
`0 ≤ prix ≤ 10^9`.

## API

```http
GET /api/tva
```

Retourne `currencies`, `rates`, `bases`, `rounding`, `maxLines`,
`amountDefaults`, `invoiceDefaults`.

```http
POST /api/tva
Content-Type: application/json

{ "input": { "value": 120, "basis": "ttc", "ratePct": 20 } }
```

```json
{ "app": "tva-claire", "mode": "amount", "result": { "ht": 10000, "vat": 2000, "ttc": 12000 } }
```

Avec `lines`, la route renvoie `mode: "invoice"` et les lignes, la ventilation
par taux et les totaux. Codes d'erreur stables : `CROSS_ORIGIN_FORBIDDEN`,
`INVALID_JSON`, `REQUEST_TOO_LARGE`, `VAT_INVALID_INPUT` (avec `fields`),
`VAT_FAILED`. La route est same-origin, limitée à 64 Ko et renvoie
`Cache-Control: no-store`.

## Défauts et périmètre

- Taux proposés : ceux de France métropolitaine (20 %, 10 %, 5,5 %, 2,1 %). Ce
  ne sont pas des taux universels : l'outil laisse saisir un taux libre.
- Aucune conversion de devise, aucun appel réseau côté navigateur.
- Ce n'est pas une facture conforme, ni un logiciel de facturation, ni un
  conseil fiscal. La mention est affichée sur la page.
- La FAQ rappelle que la franchise en base ne facture pas de TVA et impose la
  mention « TVA non applicable, art. 293 B du CGI ».

## SEO et découverte

- `/tva` est indexable, dans `app/sitemap.js` et `app/robots.js`.
- `buildVatJsonLd` (`lib/marketing/structured-data.js`) émet `WebPage`,
  `SoftwareApplication` gratuite (aucune note inventée), `FAQPage` et
  `BreadcrumbList`.
- Cartes et liens internes : hub `/outils` (`lib/tools/registry.js`), `/services`
  (carte + pied de page), `/marge` (pied de page), `/tva` renvoie vers `/marge`,
  `/outils` et `/services`.

## Sécurité

- Aucune donnée utilisateur n'est stockée ni transmise : les calculs sont faits
  dans le navigateur et l'API est sans état.
- CSV : cellules entre guillemets, préfixe `'` pour tout texte commençant par
  `=`, `+`, `-`, `@`, tabulation ou retour chariot.
- Les tests vérifient l'absence de `fetch(`, d'URL externe et de secret dans le
  client.

## Ajouter une devise, un taux ou une langue

1. Devise : ajouter le code ISO dans `VAT_CURRENCIES` ; le formatage suit
   `currencyDecimals`.
2. Taux prédéfini : ajouter la valeur dans `VAT_RATES` (le taux libre reste
   disponible, aucun plafond métier à changer).
3. Langue : ajouter un bloc complet dans `VAT_COPY` avec la même structure et le
   même nombre de questions FAQ ; `tests/vat-page.test.js` impose la parité.

## Vérifications

```bash
node --test tests/vat-engine.test.js tests/vat-route.test.js tests/vat-page.test.js
npm test
npm run lint
npm run build
```
