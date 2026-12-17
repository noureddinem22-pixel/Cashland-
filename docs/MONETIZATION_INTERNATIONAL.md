# Monétisation internationale — architecture, fiscalité et mise en service

> Ce document est un guide d'ingénierie et de préparation commerciale. Il ne
> remplace pas un avis juridique ou fiscal. Les seuils, taux et obligations
> doivent être confirmés par un comptable ou un conseil fiscal dans le pays de
> l'entité qui facture.

## 0. Décision 2026-12-15 : base France

Le plan de lancement retient la **France** comme pays de l'entité qui facture,
avec **Stripe** et l'**EUR** par défaut. L'Algérie n'est plus le cadrage par
défaut : elle devient un marché secondaire servi par Polar (merchant of record)
ou une entité locale. Les sections suivantes décrivent les options techniques et
fiscales ; elles ne remplacent pas la décision juridique du propriétaire.

Conséquence sur les prix : les points de prix locaux (dont DZD) restent dans le
catalogue pour l'affichage, mais aucun paiement DZD ne doit être activé sans un
prestataire qui l'encaisse réellement.

## 1. Décision structurante : qui encaisse ?

Stripe n'accepte pas un marchand établi en Algérie. Le code ne peut pas corriger
ce point. Trois modèles sont possibles :

| Modèle | Quand le choisir | Avantages | Contraintes |
|---|---|---|---|
| Entité France / UE + Stripe | Cible Europe, MENA et internationaux avec une société européenne | Stripe Billing, Tax, Portal, factures, TVA UE, cartes | Création de société, compte bancaire, TVA, comptabilité |
| Entité dans un autre pays supporté | Le pays de l'entité est déjà supporté par Stripe | Accès complet à Stripe | Obligations locales, transferts de fonds, KYC |
| Polar (MoR) | Vendre en Algérie et dans de nombreux pays sans entité Stripe | Le MoR gère la TVA et les litiges, payout Algérie via Stripe Connect Express | Frais 5 % + 0,50 $, KYC, produit par devise à configurer |
| Paddle (MoR) | Alternative MoR | Le MoR gère la TVA et les litiges | Frais plus élevés, moins de contrôle |

Recommandation : choisir d'abord l'entité qui facture ou le MoR, puis créer le
compte dans ce pays. Ne jamais activer `BILLING_ENABLED` en production avec un
compte personnel ou un pays incohérent avec l'entité.

Le code supporte **Stripe** et **Polar** derrière `lib/billing/provider.js`.
`BILLING_PROVIDER=stripe` est le défaut ; `BILLING_PROVIDER=polar` active le
merchant of record. Les deux chemins partagent les plans, les entitlements, le
cycle de vie et l'interface Tarifs, mais gardent leurs propres IDs de prix et
leurs propres webhooks. Ne jamais mélanger les deux fournisseurs dans une même
session.

## 2. Architecture livrée

```text
Navigateur
  └─ /pricing (serveur)
       ├─ détecte pays/devise/langue
       ├─ lit le catalogue de prix locaux
       └─ POST /api/billing/checkout
            ├─ résout le prix Stripe ou le produit Polar de la devise
            ├─ crée une session Checkout (taxes, TVA, essai)
            └─ redirige vers Stripe ou Polar

Stripe
  ├─ GET /api/billing/return  → entitlement signé v2
  ├─ POST /api/billing/webhooks → vérification HMAC + idempotence
  └─ GET /api/billing/invoices → factures et liens PDF

Polar
  ├─ GET /api/billing/return  → entitlement signé v2
  └─ POST /api/billing/webhook → vérification Standard Webhooks

Serveur
  ├─ lib/billing/plans.js       → Free / Pro / Business / Enterprise
  ├─ lib/billing/pricing.js     → prix locaux, pays, devises, fallback
  ├─ lib/billing/lifecycle.js   → essai, grâce, annulation, remboursement
  ├─ lib/billing/entitlement.js → cookie HMAC v1/v2
  ├─ lib/billing/provider.js    → dispatch Stripe / Polar
  ├─ lib/billing/webhooks.js    → signature et mapping d'événements Stripe
  ├─ lib/billing/polar.js       → API Polar et signature webhook
  └─ lib/billing/event-store.js → idempotence Upstash (dégrade ouvert)
```

## 3. Catalogue de plans

| Plan | Prix | Messages / jour | Sièges | API | Équipe | SSO | Support |
|---|---|---:|---:|---|---|---|---|
| Free | 0 | 5 | 1 | Non | Non | Non | Standard |
| Pro | payant | 100 | 1 | Non | Non | Non | Standard |
| Business | sur devis | 500 | 5 | Oui | Oui | Non | Prioritaire |
| Enterprise | sur devis | juste usage | illimité | Oui | Oui | Oui | Prioritaire |

Le plan gratuit reste plafonné. Le plan Pro garde un plafond quotidien
(`PRO_DAILY_MESSAGES`, défaut 100) pour préserver la marge. Le Worker reste la
limite dure anti-abus ; Upstash est le compteur applicatif.

Les entitlements sont signés en HMAC. La version 2 transporte le plan, les
fonctionnalités, les limites, la devise, le pays, l'intervalle, l'essai, la
grâce et l'annulation. Les anciens cookies v1 restent valides : ils sont
interprétés comme Pro.

## 4. Prix internationaux : prix locaux, pas conversion FX

Le catalogue `lib/billing/pricing.js` contient des **points de prix locaux**
explicites (par exemple 9,99 EUR, 10,99 USD, 8,99 GBP, 39,99 AED, 1 499 DZD,
6 500 XOF). Ce ne sont pas des conversions automatiques : un taux de change
change tous les jours, pas un prix commercial.

Règles :

1. Un prix affiché n'est facturé que si un `STRIPE_PRICE_*` (Stripe) ou un
   `POLAR_PRODUCT_*` (Polar) existe pour cette
   devise et cet intervalle.
2. Sans prix local, la page affiche le prix de la devise par défaut et indique
   que la facturation reste dans cette devise.
3. On ne fabrique jamais un stock, un EAN, un prix ou une disponibilité.
4. Les prix locaux sont revus périodiquement avec le marché et la fiscalité.

Exemples de points de prix Pro (extrait) :

| Devise | Mensuel | Annuel |
|---|---:|---:|
| EUR | 9,99 | 99,00 |
| USD | 10,99 | 109,00 |
| GBP | 8,99 | 89,00 |
| AED | 39,99 | 399,00 |
| KWD | 3,500 | 35,000 |
| TND | 29,999 | 299,990 |
| DZD | 1 499 | 14 990 |
| XOF | 6 500 | 65 000 |

Le montant affiché est un prix commercial recommandé. Le montant réellement
débité vient du prix Stripe. Les deux doivent rester alignés.

### Correspondance des prix Stripe

```text
STRIPE_PRICE_PRO_MONTHLY          # devise par défaut (EUR par défaut)
STRIPE_PRICE_PRO_YEARLY
STRIPE_PRICE_PRO_MONTHLY_EUR      # variante explicite EUR
STRIPE_PRICE_PRO_YEARLY_EUR
STRIPE_PRICE_PRO_MONTHLY_USD
STRIPE_PRICE_PRO_YEARLY_USD
STRIPE_PRICE_PRO_MONTHLY_GBP
...
```

Pour une devise autre que la devise par défaut, seule la clé suffixée est
utilisée. C'est volontaire : on ne facture pas un client en USD avec un prix
EUR.

### Correspondance des produits Polar

```text
POLAR_PRODUCT_PRO_MONTHLY          # produit par défaut
POLAR_PRODUCT_PRO_YEARLY
POLAR_PRODUCT_PRO_MONTHLY_USD
POLAR_PRODUCT_PRO_YEARLY_USD
POLAR_PRODUCT_PRO_MONTHLY_GBP
...
```

Polar facture le prix configuré sur le produit. Le catalogue local reste un
prix commercial indicatif : aligner chaque produit Polar sur le prix affiché
pour la devise correspondante. Sans produit suffixé, le produit par défaut est
utilisé et la page indique la devise de facturation.

## 5. Détection pays, devise et langue

Ordre de résolution :

1. Devise choisie dans le cookie `dahka_currency` (préférence utilisateur).
2. Devise demandée explicitement dans le corps du checkout.
3. Devise du pays détecté.
4. Devise par défaut (`BILLING_CURRENCY`, EUR par défaut).

Le pays est lu dans les en-têtes de plateforme, jamais dans un en-tête client
arbitraire :

- `cf-ipcountry` (Cloudflare)
- `x-vercel-ip-country` (Vercel)
- `x-country-code`
- à défaut, la région de `Accept-Language`

`x-forwarded-for` n'est pas utilisé pour choisir un pays. Un pays inconnu tombe
sur `BILLING_DEFAULT_COUNTRY` (FR par défaut). Sans `Accept-Language`, la locale
tombe sur `BILLING_DEFAULT_LOCALE` (`fr-FR` par défaut).

La langue de la page Tarifs est choisie parmi `fr`, `en`, `ar`. L'arabe active
`dir="rtl"`. Le sélecteur de devise écrit uniquement un cookie de préférence
non sensible. Les cartes de plans, le panneau de licence, les erreurs de
checkout et les dates de facture suivent la même locale. Les libellés vivent
dans `lib/billing/messages.js` et doivent rester parallèles entre `fr`, `en` et
`ar` ; `tests/billing-pricing-messages.test.js` le vérifie.

Chaque intervalle utilise la devise réellement facturable qui lui correspond :
si un prix annuel local manque, le bouton annuel repasse sur la devise par
défaut et la note de repli l'indique, sans réutiliser la devise du mensuel.

## 6. TVA, taxes et factures

Le checkout Stripe active, quand la configuration le permet :

- `automatic_tax` (Stripe Tax) ;
- la collecte d'adresse de facturation ;
- la collecte du numéro de TVA / tax ID ;
- les factures Stripe et leurs liens PDF.

Avec Polar, le merchant of record gère la TVA et les factures. Le code transmet
le produit et la devise ; les obligations fiscales restent celles de Polar et
doivent être vérifiées dans le dashboard Polar.

Obligations à valider avant lancement :

| Zone | Points à confirmer |
|---|---|
| UE | TVA par pays, OSS/IOSS, autoliquidation B2B, droit de rétractation 14 jours pour les services numériques et renonciation expresse |
| Royaume-Uni | TVA, seuil d'inscription, factures conformes |
| Norvège | VOEC pour les ventes à distance |
| Suisse | TVA, seuil d'inscription, représentation fiscale si nécessaire |
| Canada | GST/HST, seuils par province, inscriptions |
| Australie | GST, services importés de faible valeur |
| Inde | GST, régime OIDAR, facturation locale |
| Golfe | TVA UAE/Arabie saoudite, tax ID, factures arabes/anglaises |
| Algérie | Stripe indisponible ; entité/MoR ou prestataire local à choisir ; ne pas inventer un paiement DZD |
| États-Unis | nexus économique par État, sales tax, Stripe Tax |

La devise de facturation, la langue de la facture, la conservation des factures
et les mentions légales doivent être validées pays par pays. Les factures
Stripe restent la source de vérité ; `/api/billing/invoices` ne fait que les
lister pour le client authentifié par son entitlement.

## 7. Cycle de vie de l'abonnement

| Situation | Comportement code |
|---|---|
| `active` | Accès au plan jusqu'à `currentPeriodEnd` |
| `trialing` | Accès jusqu'à `trialEnd` |
| `past_due` | Accès pendant `BILLING_GRACE_DAYS` (défaut 3), puis retour Free |
| `canceled` / `unpaid` | Retour Free ; le cookie est nettoyé au prochain statut |
| Annulation en fin de période | `cancelAtPeriodEnd` exposé, accès maintenu jusqu'à la fin |
| Remboursement total | Action `revoke` mappée ; l'accès est coupé à la revérification du statut fournisseur |
| Essai | `BILLING_TRIAL_DAYS`, exposé dans l'entitlement |

Les webhooks Stripe sont vérifiés par HMAC SHA-256 avec tolérance de 5 minutes.
L'idempotence utilise Upstash (`SET NX EX`). Sans Upstash, le webhook reste
traité mais le mode est signalé `degraded` : une panne de store ne doit pas
provoquer une boucle de retry Stripe infinie. Les webhooks Polar utilisent les
en-têtes Standard Webhooks (`webhook-id`, `webhook-timestamp`,
`webhook-signature`). Quand `ACCOUNTS_ENABLED=true` et `DATABASE_URL` sont
définis, chaque événement est aussi inséré dans `dahka_billing.webhook_events`
(clé primaire = identifiant fournisseur). Une panne de base est journalisée mais
ne fait pas échouer la livraison. Aucun webhook ne remplace le fournisseur comme
source de vérité : `/api/billing/status` revérifie l'abonnement. Quand les comptes
sont activés, chaque événement est aussi projeté dans `customers` /
`subscriptions` / `license_keys`, et `/status` peut s'appuyer sur ces lignes si le
fournisseur est injoignable.

Événements mappés :

- `checkout.session.completed`
- `customer.subscription.created/updated/deleted/paused`
- `invoice.paid`
- `invoice.payment_failed`
- `charge.refunded`
- `customer.subscription.trial_will_end`

### Attribution des paiements

Le cookie first-party `dahka_attribution` est lu par `/api/billing/checkout` et
recopié dans les métadonnées du fournisseur : `utm_source`, `utm_medium`,
`utm_campaign`, `utm_content`, `utm_term` et `ref`. Stripe et Polar reçoivent
aussi `plan`, `interval`, `currency`, `country`, `product` et `locale`. Stripe
les stocke sur la session Checkout et l'abonnement ; Polar les stocke sur le
checkout. Cela permet de rapprocher un abonnement payé d'une campagne TikTok ou
d'un affilié, et de segmenter le revenu par formule, intervalle, devise et pays
sans dépendre uniquement du funnel analytics côté navigateur. Les valeurs sont
nettoyées par `lib/attribution.js` (longueur, caractères, liste de clés) avant
d'être envoyées au fournisseur.

### E-mails transactionnels

`EMAILS_ENABLED=true` active l'envoi best effort via `EMAIL_WEBHOOK_URL`. Le
payload contient `{to, from, subject, text, template, locale, metadata}` et peut
être branché sur Resend, Postmark, Make ou Zapier. Les templates FR/EN/AR vivent
dans `lib/email/messages.js` :

- `welcome` : `checkout.session.completed` (Stripe) ou `order.paid` (Polar) ;
- `payment_failed` : `invoice.payment_failed` (Stripe) ou
  `subscription.past_due` (Polar), avec le nombre de jours de grâce ;
- `trial_ending` : `customer.subscription.trial_will_end` (Stripe) ;
- `winback` : perte immédiate d'accès (`customer.subscription.deleted` Stripe,
  `subscription.revoked` Polar, remboursement). Polar `subscription.canceled`
  n'envoie pas de winback : le client peut conserver l'accès jusqu'à la fin de
  la période.

Une erreur d'e-mail est journalisée et ne fait jamais échouer le webhook
fournisseur. Sans `EMAILS_ENABLED=true`, `EMAIL_WEBHOOK_URL` et `EMAIL_FROM`,
l'envoi est ignoré et `billing:preflight` émet le warning
`EMAILS_NOT_CONFIGURED`.

## 8. API

### `POST /api/billing/checkout`

```json
{ "interval": "monthly", "currency": "usd", "country": "US", "plan": "pro" }
```

- `interval` : `monthly` ou `yearly`.
- `currency` : optionnelle, doit exister dans le catalogue.
- `country` : optionnel, code ISO à deux lettres.
- `plan` : `pro` uniquement en paiement en ligne aujourd'hui.

Réponses : `200 { url, provider, currency, country, fallback }`, `400` pour une
entrée invalide, `503 PRICE_NOT_CONFIGURED` si aucun prix fournisseur n'existe.

### `GET /api/billing/status`

Retourne le plan, le statut, la période, l'essai, la grâce, l'annulation, la
devise, le pays, les fonctionnalités et les limites. Revérifie le fournisseur
actif (Stripe ou Polar).

### `GET /api/billing/invoices`

Retourne les 12 dernières factures du client : numéro, statut, devise,
montants, dates, lien hébergé et PDF. Exige un entitlement actif.

### `POST /api/billing/webhooks`

Endpoint serveur à serveur pour Stripe. Exige `STRIPE_WEBHOOK_SECRET`.
Répond `200` pour un événement valide ou dupliqué, `400` pour une signature
invalide, `503` si le webhook n'est pas configuré. Quand `ACCOUNTS_ENABLED=true`
et `DATABASE_URL` sont définis, l'événement brut est aussi stocké dans
`dahka_billing.webhook_events` (`persisted` dans la réponse).

### `POST /api/billing/webhook`

Endpoint serveur à serveur pour Polar. Exige `POLAR_WEBHOOK_SECRET` et vérifie
les en-têtes Standard Webhooks. Répond `202` pour un événement valide, `401`
pour une signature invalide, `503` si le webhook n'est pas configuré.

### `POST /api/billing/activate`

Active une clé `DAHKA-...` sur un autre appareil après revérification du
fournisseur.

### `POST /api/billing/portal`

Ouvre le portail du fournisseur (Stripe Billing Portal ou Polar customer
session) pour gérer ou annuler l'abonnement.

## 9. Variables d'environnement

```text
BILLING_ENABLED=true
BILLING_ENFORCEMENT=true
BILLING_PROVIDER=stripe
BILLING_CURRENCY=eur
BILLING_DEFAULT_COUNTRY=FR
BILLING_DEFAULT_LOCALE=fr-FR
BILLING_COOKIE_SECRET=<32+ caractères aléatoires>
BILLING_SITE_URL=https://<staging>
BILLING_TRIAL_DAYS=0
BILLING_GRACE_DAYS=3
BILLING_SALES_EMAIL=<adresse commerciale>
EMAILS_ENABLED=true
EMAIL_WEBHOOK_URL=https://hooks.example.com/dahka-email
EMAIL_WEBHOOK_TOKEN=<token optionnel>
EMAIL_FROM=DAHKA IA <no-reply@dahka.example>
EMAIL_REPLY_TO=<adresse de réponse>
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_PRO_MONTHLY=price_...
STRIPE_PRICE_PRO_YEARLY=price_...
STRIPE_PRICE_PRO_MONTHLY_USD=price_...
STRIPE_PRICE_PRO_YEARLY_USD=price_...
STRIPE_AUTOMATIC_TAX=true
STRIPE_TAX_BEHAVIOR=exclusive
STRIPE_TAX_ID_COLLECTION=true
STRIPE_BILLING_ADDRESS_COLLECTION=required
PRO_DAILY_MESSAGES=100
UPSTASH_REDIS_REST_URL=https://<staging>.upstash.io
UPSTASH_REDIS_REST_TOKEN=<token>
```

Variante Polar :

```text
BILLING_PROVIDER=polar
POLAR_ACCESS_TOKEN=polar_oat_...
POLAR_PRODUCT_PRO_MONTHLY=<uuid>
POLAR_PRODUCT_PRO_YEARLY=<uuid>
POLAR_PRODUCT_PRO_MONTHLY_USD=<uuid>
POLAR_PRODUCT_PRO_YEARLY_USD=<uuid>
POLAR_API_BASE=https://sandbox-api.polar.sh
POLAR_WEBHOOK_SECRET=whsec_...
```

Créer les produits et prix Polar par devise depuis le price book :

```bash
npm run polar:setup -- --currencies=eur,usd,dzd          # dry run
npm run polar:setup -- --currencies=eur,usd,dzd --apply  # crée les produits
npm run polar:setup -- --all --apply                     # les 34 devises
```

Le script est idempotent : il réutilise un produit existant via les métadonnées
`dahka_plan`, `dahka_interval`, `dahka_currency` et ne réécrit jamais un ID déjà
présent dans l'environnement. Il imprime les clés `POLAR_PRODUCT_PRO_*` à reporter
dans Vercel. `billing:preflight -- --check-provider` reste l'autorité pour vérifier
que chaque produit est récurrent, non archivé et aligné sur le prix affiché.

Ne jamais committer ces valeurs. Le dépôt ne doit contenir aucune clé de
paiement.

## 10. Matrice de test Sandbox

| Test | Attendu |
|---|---|
| Carte `4242 4242 4242 4242` | Checkout réussi, entitlement Pro |
| Carte de refus Stripe | Message d'erreur, pas d'entitlement |
| Prix EUR / USD / GBP | Devise correcte, montant correct |
| Devise sans prix local | Fallback affiché, facturation en devise par défaut |
| Adresse hors UE | Taxe calculée par Stripe Tax |
| Numéro de TVA UE | Collecte et application selon Stripe Tax |
| Checkout Polar sandbox | Redirection Polar, entitlement Pro |
| Webhook Stripe signé | `200`, action mappée |
| Webhook Stripe rejoué | `200 duplicate:true` |
| Webhook Stripe mal signé | `400 INVALID_SIGNATURE` |
| Webhook Polar signé | `202`, audit |
| Webhook Polar mal signé | `401 INVALID_SIGNATURE` |
| `invoice.payment_failed` | `past_due` + grâce |
| Annulation portail | `cancelAtPeriodEnd` puis Free à la fin |
| Remboursement total | Action `revoke` mappée, accès coupé au prochain `/status` |
| Factures Stripe | Liste et PDF accessibles |

## 11. Go-live

- [ ] Entité et pays de facturation validés, ou MoR Polar choisi.
- [ ] Compte Stripe ou Polar live, KYC terminé.
- [ ] TVA / Stripe Tax ou TVA MoR configurés et testés.
- [ ] Prix live créés pour chaque devise vendue.
- [ ] Montants affichés alignés sur les prix fournisseur.
- [ ] `BILLING_COOKIE_SECRET` ≥ 32 caractères, hors dépôt.
- [ ] Webhook du fournisseur configuré et endpoint enregistré.
- [ ] Upstash configuré et testé.
- [ ] Portail client activé dans le dashboard du fournisseur.
- [ ] Factures et mentions légales validées.
- [ ] Test Sandbox complet.
- [ ] Rollback : `BILLING_ENABLED=false` remet le service en gratuit.
- [ ] Aucun paiement réel avant validation explicite.

## 12. Déploiement par marché

1. **France / UE** : entité UE, Stripe Tax, TVA, factures, portail. Marché de
   référence pour la conformité.
2. **Golfe** : prix AED/SAR/QAR/KWD, collecte de tax ID, factures bilingues.
3. **Afrique du Nord** : prix TND/MAD/DZD, Polar ou entité/MoR ; ne pas activer
   un paiement DZD sans prestataire qui l'encaisse réellement.
4. **Afrique subsaharienne** : prix ZAR/NGN/KES/XOF, contrôle du risque et des
   moyens de paiement.
5. **Amérique du Nord / Océanie** : USD/CAD/AUD/NZD, sales tax/GST, Stripe Tax.
6. **Asie du Sud** : INR/PKR, GST/OIDAR, facturation locale.

Chaque marché doit être activé avec ses propres prix fournisseur, ses tests de
taxe et sa politique de remboursement. Ne pas activer une devise sans prix live.

## 13. Limites et blocages actuels

- Pas d'entité de facturation confirmée : **NO-GO commercial**. Décision
  2026-12-15 : entité France à immatriculer, Stripe en cible.
- Stripe n'opère pas en Algérie : **BLOCKED** tant que l'entité ou le MoR n'est
  pas choisi.
- Polar est intégré côté code, mais le compte, le KYC et les produits live ne
  sont pas configurés : **BLOQUÉ**.
- Les prix locaux sont des recommandations commerciales, pas des montants
  validés fiscalement.
- Les webhooks alimentent un stockage durable et un repli d'accès, mais le
  fournisseur reste la source de vérité.
- Aucun paiement réel, aucun abonnement live, aucune clé de paiement dans le
  dépôt.

## 14. Preuves techniques

```bash
npm test          # suite complète : pricing, entitlements v2, lifecycle, webhooks, Polar, factures, messages FR/EN/AR
npm run lint
npm run build
```

Les tests couvrent notamment :

- `tests/billing-pricing.test.js`
- `tests/billing-plans.test.js`
- `tests/billing-entitlement-v2.test.js`
- `tests/billing-lifecycle.test.js`
- `tests/billing-webhooks.test.js`
- `tests/billing-event-store.test.js`
- `tests/billing-invoices-route.test.js`
- `tests/billing-webhook-route.test.js`
- `tests/billing-checkout-international.test.js`
- `tests/billing-polar-international.test.js`
- `tests/polar-setup.test.js`
- `tests/billing-pricing-messages.test.js`
- `tests/billing-status-fallback.test.js`
