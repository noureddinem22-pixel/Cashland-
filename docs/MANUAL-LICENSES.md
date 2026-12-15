# Licences manuelles DAHKA

Ce mode vend Pro sans Polar, Stripe ni Shopify. Le propriétaire encaisse par
virement, Wise ou PayPal, puis émet une clé signée. Le client l'active sur
`/pricing`.

Il ne remplace pas les obligations légales, fiscales et de facturation. Il
permet de commencer à encaisser quand aucun prestataire de paiement n'est
disponible, notamment depuis l'Algérie.

## Fonctionnement

- La clé est un jeton `DAHKA-...` signé en HMAC-SHA256 avec
  `BILLING_COOKIE_SECRET`.
- Le contenu signé est `manual:<plan>:<expiration>:<nonce>`.
- `POST /api/billing/activate` vérifie la signature et l'expiration, puis pose
  le cookie d'accès habituel.
- Aucun appel réseau au prestataire n'est fait pour une clé manuelle.
- Une clé expirée est refusée avec `LICENSE_EXPIRED`.

## Configuration Vercel

`MANUAL_LICENSES=true` est déjà déclaré dans `vercel.json`. Il ne reste qu'à
ajouter le secret en Production, puis à redéployer :

```text
BILLING_COOKIE_SECRET=<32+ caractères aléatoires>
```

Variables :

```text
BILLING_ENFORCEMENT=true
BILLING_SALES_EMAIL=<adresse de vente>
LEADS_WEBHOOK_URL=<webhook de commande>   # optionnel
```

Le mode manuel exige un chemin de commande : `BILLING_SALES_EMAIL` **ou**
`LEADS_WEBHOOK_URL`. Sans les deux, `billing:preflight` bloque avec
`SALES_EMAIL_MISSING`. Avec `LEADS_WEBHOOK_URL` et les six `LEGAL_*`, la carte
Pro affiche un formulaire « Commander une licence » ; sinon elle affiche un
lien `mailto:`.

`BILLING_ENABLED` peut rester absent : les boutons de paiement en ligne restent
fermés, mais le panneau « J'ai déjà un abonnement » accepte les clés manuelles.
`npm run billing:preflight` accepte ce mode avec l'avertissement `MANUAL_ONLY`.

Vérifier après déploiement :

```bash
curl -sS https://dahka-chatbot-repaired.vercel.app/api/health
```

`billing.manualLicenses` doit être `true` et `billing.manualReady` doit passer à
`true`. Si `manualReady` reste `false`, le secret est absent ou fait moins de 32
caractères.

`BILLING_ENFORCEMENT=true` active le quota gratuit et le plafond Pro. Sans
Upstash, le plafond Pro dégrade ouvert : le limiteur du Worker reste la limite
dure. Ne pas promettre « illimité ».

Générer le secret sans le coller dans un terminal partagé :

```bash
openssl rand -hex 32
```

## Émettre une clé

Le secret doit être celui configuré côté serveur.

```bash
BILLING_COOKIE_SECRET='<le secret>' npm run license:issue -- --plan pro --days 365
```

Sortie :

```text
Plan: pro
Expires: 2027-12-15T12:00:00.000Z
License: DAHKA-...
```

Envoyer la clé au client après réception du paiement. Le client la colle dans
`/pricing`, section « J'ai déjà un abonnement ».

Pour un accès de 30 jours :

```bash
BILLING_COOKIE_SECRET='<le secret>' npm run license:issue -- --plan pro --days 30
```

## Enregistrer la vente au registre

Après encaissement, la vente peut être archivée avec un numéro de facture local :

```bash
DATABASE_URL='postgres://…' BILLING_COOKIE_SECRET='<le secret>' \
  npm run license:issue -- --plan pro --days 365 \
  --invoice --amount 9900 --currency eur --email client@example.com
```

`--amount` est en centimes. La commande crée ou met à jour le client
(fournisseur `manual`, identifiant dérivé de l'e-mail, jamais l'e-mail en clair
comme identifiant), puis insère la vente en `paid` dans `invoice_ledger`.

```text
Invoice: DAHKA-2026-0001
Amount: 99.00 EUR
Plan: pro
Expires: 2027-12-15T12:00:00.000Z
License: DAHKA-...
```

Rejouer la même licence ne crée pas de doublon. L'export comptable reprend
ensuite la ligne :

```bash
DATABASE_URL='postgres://…' npm run accounting:export -- --year 2026 --sep ";" --out factures-2026.csv
```

Ce numéro est une référence interne. Il ne remplace pas la facture légale, qui
doit être émise par le propriétaire ou son fournisseur avec les mentions
obligatoires.

## Sécurité

- La clé est un bearer token : ne pas la publier, ne pas la mettre dans une URL.
- Le secret ne doit jamais être commité. Le changer invalide toutes les clés et
  tous les cookies d'entitlement existants.
- Il n'existe pas de liste de révocation : préférer des durées courtes
  (30 à 90 jours) et renouveler manuellement.
- Ne pas vendre de licence « à vie » avec ce mécanisme.
- Un remboursement ne révoque pas automatiquement la clé. Révoquer en changeant
  le secret, ce qui déconnecte tous les clients, ou attendre l'expiration.
- Le propriétaire reste responsable de la TVA, des mentions légales et de la
  facturation.

## Limites

- Pas de renouvellement automatique.
- Pas de portail de gestion ni de factures dans l'application.
- Pas de webhook ni de rapprochement bancaire automatique : la vente est
  enregistrée manuellement avec `--invoice`.
- Pas de remboursement automatique.
- Le plan Business/Enterprise reste sur devis manuel.

## Vérification

```bash
npm test
npm run check:env
npm run build
```

Les tests `tests/manual-license.test.js` couvrent l'émission, l'expiration, la
signature altérée, l'activation sans prestataire et le refus quand
`MANUAL_LICENSES` est désactivé.
