# Licences manuelles DAHKA

Ce mode vend Pro sans Polar, Stripe ni Shopify. Le propriétaire encaisse par
virement, Wise ou PayPal, puis émet une clé signée. Le client l'active sur
`/pricing`.

Il ne remplace pas les obligations légales, fiscales et de facturation. Il
permet de commencer à encaisser quand aucun prestataire de paiement n'est
disponible, notamment depuis l'Algérie.

## Deux modes de signature

### Ed25519 (recommandé, sans secret serveur)

- `npm run license:keygen` génère une paire de clés.
- La clé privée reste hors ligne. Elle seule peut émettre des licences.
- La clé publique est versionnée dans `vercel.json` sous
  `MANUAL_LICENSE_PUBLIC_KEY`. Elle ne permet pas de forger une licence.
- Le serveur vérifie la signature avec la clé publique : aucun
  `BILLING_COOKIE_SECRET` n'est nécessaire pour activer ou conserver l'accès.
- Le jeton a la forme `DAHKA2-<payload>.<signature>`.

### HMAC (hérité)

- La clé est un jeton `DAHKA-...` signé en HMAC-SHA256 avec
  `BILLING_COOKIE_SECRET`.
- Le même secret doit être présent sur le serveur et sur la machine qui émet
  la clé.
- Ce mode reste utile si une clé Ed25519 n'est pas disponible, mais il exige
  un secret partagé supplémentaire.

Dans les deux modes :

- Aucun appel réseau au prestataire n'est fait pour une clé manuelle.
- Une clé expirée est refusée avec `INVALID_LICENSE`.
- Une clé est un bearer token : ne pas la publier, ne pas la mettre dans une URL.

## Configuration de lancement

`vercel.json` porte la configuration non secrète :

```json
{
  "env": {
    "MANUAL_LICENSES": "true",
    "BILLING_SITE_URL": "https://dahka-chatbot-repaired.vercel.app",
    "MANUAL_LICENSE_PUBLIC_KEY": "<clé publique Ed25519>",
    "LEGAL_HOST_NAME": "Vercel Inc.",
    "LEGAL_HOST_ADDRESS": "440 N Barranca Ave #4133, Covina, CA 91723, USA"
  }
}
```

Il reste à fournir, dans le même fichier ou dans l'environnement Vercel :

```text
BILLING_SALES_EMAIL=<adresse de vente>
LEGAL_ENTITY_NAME=<raison sociale>
LEGAL_ENTITY_ADDRESS=<adresse complète>
LEGAL_CONTACT_EMAIL=<e-mail de contact>
LEGAL_PUBLICATION_DIRECTOR=<directeur de publication>
```

Les six valeurs `LEGAL_*` doivent être complètes avant de vendre : sinon
`/confidentialite`, `/cgv` et `/mentions-legales` restent en 404 et
`billing:preflight` bloque avec `LEGAL_NOT_CONFIGURED`.

Le mode manuel exige aussi un chemin de commande, sinon le prix Pro est affiché
sans aucun moyen d'acheter : `MANUAL_ORDER_URL`, `BILLING_SALES_EMAIL`, ou
`LEADS_WEBHOOK_URL` **avec** les six valeurs `LEGAL_*` (le formulaire ne rend pas
sans les pages légales). Sans chemin, `billing:preflight` bloque avec
`SALES_EMAIL_MISSING` et `/pricing` affiche « paiement disponible
prochainement » au lieu d'un bouton mort.

`BILLING_ENABLED` peut rester absent : les boutons de paiement en ligne restent
fermés, mais le panneau « J'ai déjà un abonnement » accepte les clés manuelles.
`npm run billing:preflight` accepte ce mode avec les avertissements
`MANUAL_ONLY` et, sans secret HMAC, `MANUAL_KEY_ONLY`.

## Générer la paire Ed25519

```bash
npm run license:keygen
```

Sortie :

```text
Private key: /…/.secrets/manual-license-private.key
Keep this file offline. It can issue licenses; never commit it.
Public key for vercel.json / MANUAL_LICENSE_PUBLIC_KEY:
MCowBQYDK2VwAyEA...
```

- Copier la clé publique dans `vercel.json`, puis redéployer.
- Sauvegarder la clé privée dans un gestionnaire de secrets ou un support hors
  ligne. `.secrets/` est ignoré par Git.
- Vérifier que la paire correspond avant de vendre :

```bash
npm run license:doctor -- --private-key .secrets/manual-license-private.key
```

Sortie attendue :

```text
Private key: /…/.secrets/manual-license-private.key (not printed)
Public key source: vercel.json
Pair: MATCH
Activation page: https://dahka-chatbot-repaired.vercel.app/pricing#license
```

Si la sortie affiche `PAIR_MISMATCH`, la clé privée ne correspond pas à
`MANUAL_LICENSE_PUBLIC_KEY` : les clés émises seraient refusées par le site.
Tournez la paire avant d'encaisser.

- Pour tourner la clé : `npm run license:keygen -- --force`, remplacer la clé
  publique dans `vercel.json` et redéployer. Toutes les anciennes licences
  Ed25519 deviennent invalides.

## Émettre une clé

```bash
npm run license:issue -- \
  --private-key .secrets/manual-license-private.key \
  --plan pro --days 365
```

Sortie :

```text
Plan: pro
Expires: 2027-12-16T12:00:00.000Z
License: DAHKA2-...
Activate at: https://dahka-chatbot-repaired.vercel.app/pricing#license
```

La commande refuse d'afficher une clé Ed25519 si elle ne se vérifie pas avec
`MANUAL_LICENSE_PUBLIC_KEY` (variable d'environnement ou `vercel.json`). Pour
vérifier une autre clé publique, passez `--public-key <clé>`. Cela évite
d'envoyer au client une clé que le site rejetterait.

Envoyer la clé et le lien d'activation au client après réception du paiement.
Le client la colle dans `/pricing`, section « J'ai déjà un abonnement ».
En mode manuel, la carte Pro affiche d'abord le prix annuel, qui est la formule
par défaut de la commande.

Pour un accès de 30 jours :

```bash
npm run license:issue -- \
  --private-key .secrets/manual-license-private.key \
  --plan pro --days 30
```

Mode HMAC hérité :

```bash
BILLING_COOKIE_SECRET='<le secret>' npm run license:issue -- --plan pro --days 365
```

## Enregistrer la vente au registre

Après encaissement, la vente peut être archivée avec un numéro de facture local :

```bash
DATABASE_URL='postgres://…' \
  npm run license:issue -- \
  --private-key .secrets/manual-license-private.key \
  --plan pro --days 365 \
  --invoice --amount 9900 --currency eur --email client@example.com
```

`--amount` est en centimes. `--currency` doit être une devise du livre de prix
(`npm run pricing:coverage` en liste 34) : une devise inconnue est refusée avec
`INVALID_CURRENCY` au lieu d'être archivée dans un grand livre qui ne saurait pas
l'interpréter. Un montant qui ne correspond ni au mensuel ni à l'annuel du livre
de prix affiche un avertissement (une remise reste possible), sans bloquer la
vente. La commande crée ou met à jour le client
(fournisseur `manual`, identifiant dérivé de l'e-mail, jamais l'e-mail en clair
comme identifiant), puis insère la vente en `paid` dans `invoice_ledger`.

```text
Invoice: DAHKA-2026-0001
Amount: 99.00 EUR
Plan: pro
Expires: 2027-12-16T12:00:00.000Z
License: DAHKA2-...
```

Rejouer la même licence ne crée pas de doublon. L'export comptable reprend
ensuite la ligne :

```bash
DATABASE_URL='postgres://…' npm run accounting:export -- --year 2026 --sep ";" --out factures-2026.csv
```

Ce numéro est une référence interne. Il ne remplace pas la facture légale, qui
doit être émise par le propriétaire ou son fournisseur avec les mentions
obligatoires.

## Vérifier après déploiement

```bash
curl -sS https://dahka-chatbot-repaired.vercel.app/api/health
```

`billing.manualLicenses` doit être `true` et `billing.manualReady` doit passer à
`true`. Si `manualReady` reste `false`, la clé publique est absente ou invalide.

Tester une clé :

```bash
curl -sS -c cookies.txt \
  -H 'content-type: application/json' \
  -d '{"license":"DAHKA2-..."}' \
  https://dahka-chatbot-repaired.vercel.app/api/billing/activate

curl -sS -b cookies.txt \
  https://dahka-chatbot-repaired.vercel.app/api/billing/status
```

La réponse doit contenir `"plan":"pro"` et `"source":"manual"`.

## Sécurité

- La clé privée Ed25519 ne doit jamais être commitée, envoyée par e-mail ou
  stockée dans Vercel. Elle permet d'émettre toutes les licences.
- La clé publique peut être versionnée : elle ne permet que de vérifier.
- Il n'existe pas de liste de révocation : préférer des durées courtes
  (30 à 90 jours) et renouveler manuellement.
- Ne pas vendre de licence « à vie » avec ce mécanisme.
- Un remboursement ne révoque pas automatiquement la clé. Pour révoquer
  globalement, tourner la paire et redéployer.
- Le propriétaire reste responsable de la TVA, des mentions légales et de la
  facturation.

## Limites

- Pas de renouvellement automatique.
- Pas de portail de gestion ni de factures dans l'application.
- Pas de webhook ni de rapprochement bancaire automatique : la vente est
  enregistrée manuellement avec `--invoice`.
- Pas de remboursement automatique.
- Sans `BILLING_COOKIE_SECRET`, le quota gratuit reste appliqué avec un cookie
  signé par un secret public de repli : c'est un plafond souple, remis à zéro en
  effaçant les cookies. Le plafond Pro dégrade à ouvert sans Upstash. Le
  limiteur du Worker reste la limite dure.
- Le plan Business/Enterprise reste sur devis manuel.

## Vérification

```bash
npm test
npm run check:env
npm run billing:preflight
npm run build
```

Les tests `tests/manual-license.test.js` couvrent le mode HMAC et
`tests/manual-license-v2.test.js` couvre Ed25519, l'activation sans secret,
l'expiration, la signature altérée et le refus quand `MANUAL_LICENSES` est
désactivé.
