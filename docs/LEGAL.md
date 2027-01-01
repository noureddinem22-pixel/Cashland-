# Pages légales & Conformité UE/France (Jalon 3)

Les quatre pages `app/(legal)/` sont livrées avec le code en **4 langues** (français, anglais, arabe RTL et darija algérienne) et restent **fermées en fail-closed** tant que l'identité réelle de l'éditeur n'est pas configurée via les variables `LEGAL_*`.

## Comportement fail-closed

| État | Résultat |
| --- | --- |
| Une ou plusieurs des 6 variables `LEGAL_*` absentes | `404` sur `/mentions-legales`, `/cgv`, `/confidentialite`, `/contact` ; liens masqués ; `POST /api/billing/checkout` bloqué en `503 LEGAL_NOT_CONFIGURED` |
| Les 6 variables d'identité `LEGAL_*` présentes et valides | Pages légales servies en FR / EN / AR RTL / Darija DZ ; checkout autorisé sous réserve du médiateur français (si applicable), du consentement explicite article L221-28 et des autres préflights |

`npm run check:env` refuse une configuration partielle et valide le format de `LEGAL_CONTACT_EMAIL`.

## Médiation de la consommation — blocage avant vente B2C en France

- La plateforme européenne de règlement en ligne des litiges (RLL/ODR) a été arrêtée le 20 juillet 2025 : ne plus la mentionner ni créer de lien vers elle.
- Pour les ventes aux consommateurs en France, le professionnel doit communiquer les coordonnées du médiateur de la consommation dont il relève (nom, adresse postale et site internet), de façon visible sur le site et dans les CGV / documents commerciaux.
- Le dépôt ne contient pas de coordonnées vérifiées d'un médiateur désigné. Ne pas en inventer : avant toute ouverture des ventes B2C, faire désigner le médiateur compétent et publier ses coordonnées réelles dans les pages légales et les CGV. Tant que ce point n'est pas validé, conserver le checkout consommateur désactivé.
- Cette correction supprime uniquement les références obsolètes à la plateforme ODR ; elle ne constitue pas une validation juridique complète.
- Les pages CGV, confidentialité et contact doivent refléter l'état réel du checkout. Quand `billing.ready` est faux, elles ne doivent pas annoncer Stripe/Polar, un portail client, un renouvellement automatique ni un traitement de carte bancaire.

## Variables d'environnement `LEGAL_*`

Requises (6 variables obligatoires — ne jamais inventer de valeur fictive) :

- `LEGAL_ENTITY_NAME` : raison sociale ou nom légal de l'éditeur
- `LEGAL_ENTITY_ADDRESS` : adresse postale du siège / domicile professionnel
- `LEGAL_CONTACT_EMAIL` : adresse e-mail de contact légal, rétractation et RGPD
- `LEGAL_PUBLICATION_DIRECTOR` : nom du directeur de la publication (LCEN)
- `LEGAL_HOST_NAME` : nom de l'hébergeur (ex. Vercel Inc.)
- `LEGAL_HOST_ADDRESS` : adresse postale de l'hébergeur

Pour les ventes B2C en France, trois coordonnées supplémentaires sont obligatoires avant activation du checkout :

- `LEGAL_MEDIATOR_NAME` : nom réel du médiateur de la consommation désigné
- `LEGAL_MEDIATOR_ADDRESS` : adresse postale réelle du médiateur
- `LEGAL_MEDIATOR_URL` : URL HTTPS officielle du médiateur (vérifiée)

Ces variables ne sont pas inventées ni requises pour les seuls parcours B2B. Le préflight et `POST /api/billing/checkout` bloquent les ventes B2C en France tant que ces coordonnées ne sont pas complètes. Lorsqu'elles sont configurées, elles sont publiées sur les mentions légales et dans les CGV.

Optionnelles (recommandées pour une entité française) :

- `LEGAL_ENTITY_FORM` : forme juridique (ex. SASU, EI, micro-entreprise)
- `LEGAL_SIRET` : numéro SIRET réel (jamais inventé)
- `LEGAL_VAT` : numéro de TVA intracommunautaire réel (si assujetti)
- `LEGAL_COUNTRY` : pays (défaut `France`)
- `LEGAL_UPDATED_AT` : date de dernière mise à jour (ex. `2026-12-24`)

## Consentement explicite Article L221-28 (Checkout)

- Sur `/pricing`, le composant `ProCheckoutPanel` impose une **case à cocher obligatoire non pré-cochée** couvrant l'acceptation des CGV/CGU et la renonciation expresse au droit de rétractation de 14 jours (art. L221-28 du Code de la consommation).
- Côté serveur, `POST /api/billing/checkout` rejette toute requête sans `withdrawalWaiverAccepted: true` et `termsAccepted: true` (`400 WITHDRAWAL_WAIVER_REQUIRED`).
- Les preuves horodatées (`l221_28_waiver_accepted`, `l221_28_waiver_timestamp`, `terms_accepted`, `legal_consent_version`) sont propagées dans les métadonnées Stripe (session + abonnement) et Polar.

## Contenu des pages

| Page | Objet |
| --- | --- |
| `/mentions-legales` | LCEN (art. 6) : éditeur, directeur de publication, hébergeur, propriété intellectuelle, médiation conso (L612-1) |
| `/cgv` | CGV/CGU multi-devises EUR/USD/DZD, paiement Stripe ou Polar dynamique, reconduction, rétractation et renonciation L221-28 |
| `/confidentialite` | RGPD (UE 2016/679) : données, bases légales, sous-traitants (Vercel, Cloudflare, Stripe/Polar, Upstash, PostgreSQL), durées, cookies, droits et CNIL |
| `/contact` | Support, facturation, exercice du droit de rétractation et des droits RGPD |

## Préflight et tests (compatibles Android/Termux)

```bash
npm run jalon3:preflight -- --allow-unconfigured
npm run jalon3:preflight -- --json --allow-unconfigured
node --test tests/legal-config.test.js tests/legal-jalon3.test.js
npm run check:env
```
