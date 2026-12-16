# Playbook revenus — DAHKA

Ce document décrit les chemins de revenus réellement supportés par le dépôt, les
variables à configurer et les décisions qui restent au propriétaire. Il ne promet
aucun montant : les chiffres sont des hypothèses de modélisation.

## 1. État vérifiable

| Levier | Code prêt | Blocage actuel |
|---|---|---|
| Abonnement Pro (Stripe/Polar) | Oui | `BILLING_ENABLED` absent, aucun compte fournisseur live |
| Essai gratuit | Oui (Stripe et Polar) | `BILLING_TRIAL_DAYS` à définir |
| Clé de licence multi-appareils | Oui | Inactif tant que la facturation est fermée |
| Pages légales | Oui | Six valeurs `LEGAL_*` manquantes |
| Analytics de funnel | Oui | `ANALYTICS_WEBHOOK_URL` absent (no-op) |
| Attribution des paiements | Oui | Cookie `dahka_attribution` recopié dans les métadonnées Stripe/Polar |
| E-mails transactionnels | Oui | `EMAILS_ENABLED` et `EMAIL_WEBHOOK_URL` absents (best effort) |
| Leads Business/Enterprise | Oui | `LEADS_WEBHOOK_URL` absent (fail-closed) |
| Affiliation Clic Dino | Oui (`/produits`) | Boutique Shopify `dahka-shop-store-2.myshopify.com` en HTTP 402 le 2026-12-15 |
| SEO acquisition | Oui | `SITE_URL` à confirmer |

## 2. Préflight avant d'encaisser

```bash
npm run billing:preflight
npm run billing:preflight -- --check-provider
```

Le préflight bloque si : facturation désactivée, secret d'entitlement trop court,
aucun identifiant produit, webhook manquant, pages légales incomplètes, ou URL
de site non HTTPS. Il avertit si : un seul intervalle est configuré
(`INTERVAL_NOT_CONFIGURED`), Upstash absent, enforcement coupé, e-mail commercial
absent ou e-mails transactionnels non configurés.

Un lancement avec le mensuel seul est donc possible : le bouton annuel est masqué
et le préflight le signale. L'annuel reste recommandé pour la trésorerie.

## 2 bis. Encaisser sans prestataire (licences manuelles)

`MANUAL_LICENSES=true` est déjà déclaré dans `vercel.json`. Il ne manque que la
clé publique Ed25519, les pages légales et un chemin de commande.
`BILLING_SALES_EMAIL` ou `LEADS_WEBHOOK_URL` est obligatoire : c'est le CTA
« Commander une licence » pour les nouveaux acheteurs. Avec le webhook leads et
les pages légales, la carte Pro affiche un formulaire de commande mesuré
(`lead_submitted`, plan `pro`) ; sinon elle affiche un lien `mailto:`.

En mode manuel, la carte Pro affiche aussi le **prix annuel** et la remise
calculée depuis le catalogue. C'est le levier de trésorerie : le formulaire de
commande propose mensuel ou annuel, avec l'annuel par défaut, et le webhook
reçoit `interval` (`monthly`/`yearly`). Émettez ensuite la clé correspondante
avec `license:issue`.

```text
MANUAL_LICENSE_PUBLIC_KEY=<clé publique affichée par npm run license:keygen>
BILLING_SALES_EMAIL=<adresse de vente>
LEGAL_ENTITY_NAME=...
LEGAL_ENTITY_ADDRESS=...
LEGAL_CONTACT_EMAIL=...
LEGAL_PUBLICATION_DIRECTOR=...
LEGAL_HOST_NAME=...
LEGAL_HOST_ADDRESS=...
```

Le préflight passe alors avec les avertissements `MANUAL_ONLY` et
`MANUAL_KEY_ONLY`, sans Stripe ni Polar. Émettre une clé avec la clé privée
conservée hors ligne :

```bash
npm run license:issue -- \
  --private-key .secrets/manual-license-private.key \
  --plan pro --days 365
```

Le client active la clé sur `/pricing`. Une clé manuelle n'est ni renouvelable,
ni remboursable, ni révocable individuellement ; faire tourner la paire
Ed25519 invalide toutes les clés. `BILLING_COOKIE_SECRET` reste optionnel et
n'ajoute que le quota gratuit et le plafond Pro ; sans lui, le limiteur du
Worker est la limite dure.

## 3. Mise en service Polar (recommandé hors UE)

1. Créer l'organisation Polar, terminer le KYC et le payout.
2. Créer au minimum un produit mensuel ; ajouter l'annuel dès que possible. Pour
   vendre en plusieurs devises, créer un produit par devise et renseigner les
   clés suffixées.
3. Renseigner dans Vercel (Production et Preview séparément) :

```text
BILLING_ENABLED=true
BILLING_PROVIDER=polar
BILLING_ENFORCEMENT=true
POLAR_ACCESS_TOKEN=polar_oat_...
POLAR_PRODUCT_PRO_MONTHLY=<uuid>
POLAR_PRODUCT_PRO_YEARLY=<uuid>
POLAR_WEBHOOK_SECRET=whsec_...
BILLING_COOKIE_SECRET=<32+ caractères aléatoires>
BILLING_SITE_URL=https://<domaine>
BILLING_SALES_EMAIL=<adresse commerciale>
EMAILS_ENABLED=true
EMAIL_WEBHOOK_URL=https://<envoyeur>/email
EMAIL_FROM=DAHKA IA <no-reply@<domaine>>
EMAIL_REPLY_TO=<adresse de réponse>
PRO_DAILY_MESSAGES=100
UPSTASH_REDIS_REST_URL=https://<instance>.upstash.io
UPSTASH_REDIS_REST_TOKEN=<token>
LEGAL_ENTITY_NAME=...
LEGAL_ENTITY_ADDRESS=...
LEGAL_CONTACT_EMAIL=...
LEGAL_PUBLICATION_DIRECTOR=...
LEGAL_HOST_NAME=...
LEGAL_HOST_ADDRESS=...
```

4. Déclarer le webhook Polar vers `/api/billing/webhook`.
5. Tester en sandbox : checkout, retour, `/api/billing/status`, licence,
   portail, webhook signé, rejeu `duplicate:true`.
6. Vérifier `npm run verify:prod -- --expect-commit <sha> --chat`.

Le code ne peut pas créer l'entité, le compte ni les produits. Sans ces étapes,
le revenu reste à zéro même si le code est correct.

## 4. Funnel mesuré

Événements émis par le client et validés côté serveur :

| Événement | Déclencheur |
|---|---|
| `landing_view` | Affichage de l'accueil ou d'une page marketing |
| `pricing_view` | Affichage de `/pricing` (`billing_ready`, `checkout_available`) |
| `catalog_view` | Affichage de `/produits` |
| `product_click` | Clic sur un lien produit affilié |
| `upgrade_clicked` | CTA Pro de l'accueil ou erreur de quota |
| `quota_reached` | Quota gratuit ou plafond Pro atteint (`plan`, `limit`) |
| `limit_reached` | 429 du Worker, seul plafond quand Upstash est absent (`source`) |
| `license_activated` | Clé de licence acceptée par `/api/billing/activate` |
| `checkout_started` | Clic sur un bouton d'abonnement (`plan`, `interval`, `country`, `amount`) |
| `checkout_success` | Retour avec `?billing=success` |
| `checkout_failed` | Erreur de checkout ou retour incomplet (`code`) |
| `lead_submitted` | Formulaire Business/Enterprise envoyé |
| `lead_failed` | Formulaire refusé ou livraison impossible |

Configuration :

```text
ANALYTICS_WEBHOOK_URL=https://<collecteur>/collect
ANALYTICS_WEBHOOK_TOKEN=<optionnel>
```

`/api/events` refuse les requêtes cross-origin, les événements inconnus et les
propriétés ressemblant à des données personnelles. Sans URL configurée, les
événements sont acceptés puis ignorés : aucun appel réseau, aucune erreur UX.

Indicateurs à suivre : visites pricing, taux de clic checkout, taux de succès,
coût IA par abonné, marge par abonné, churn mensuel.

Le cookie `dahka_attribution` est aussi recopié dans les métadonnées Stripe et
Polar au checkout. Un abonnement payé peut donc être rapproché de
`utm_source`, `utm_campaign` ou `ref` directement dans le fournisseur, même si
le navigateur a bloqué le collecteur analytics.

## 5. Leads Business/Enterprise

```text
LEADS_WEBHOOK_URL=https://<CRM ou automatisation>/leads
LEADS_WEBHOOK_TOKEN=<optionnel>
```

`/api/leads` valide le plan, le nom, l'e-mail et le consentement, ignore les bots
via un champ piège, puis transmet au webhook. Sans URL configurée, la route
répond `LEADS_NOT_CONFIGURED` et la page retombe sur `BILLING_SALES_EMAIL`.
Aucune donnée n'est stockée dans le dépôt.

## 5 bis. Catalogue affilié Clic Dino

```text
CLIC_DINO_FEED_URL=https://<boutique>/feed.json
AFFILIATE_ALLOWED_HOSTS=<boutique>,<cdn>
```

Pour une boutique Shopify, le flux public `/products.json` est accepté
directement. Shopify n'y expose pas la devise : renseigner
`CLIC_DINO_FEED_CURRENCY` (EUR pour Clic Dino) sinon tous les produits sont
ignorés.

```text
CLIC_DINO_FEED_URL=https://dahka-shop-store-2.myshopify.com/products.json
CLIC_DINO_FEED_CURRENCY=EUR
AFFILIATE_ALLOWED_HOSTS=dahka-shop-store-2.myshopify.com
```

État vérifié le 2026-12-15 : `dahka-shop-store-2.myshopify.com` et l'alias
`ntuqtu-hc.myshopify.com` répondent **HTTP 402 `Unavailable Shop`** sur
`/products.json`, `/cart.js` et `/meta.json`. La boutique est donc gelée ou
impayée. Réactiver le plan Shopify et vérifier la livraison numérique avant de
configurer le feed : sans boutique joignable, `/produits` reste vide et aucun
revenu produit n'est possible.

`/produits` lit le feed côté serveur, affiche les produits et n'émet un lien
sortant que si `affiliateUrl` a pu être construit pour un hôte autorisé. Sans
feed, la page renvoie 404 et n'apparaît pas dans le sitemap. Sans hôte autorisé,
les fiches restent visibles mais le CTA affiche « lien en cours d'activation » :
aucun clic non tracké n'est envoyé. Les liens sortants portent
`rel="sponsored noopener noreferrer"` et un événement `product_click`.

## 5 ter. Licences manuelles (sans Polar ni Stripe)

Quand aucun prestataire de paiement n'est disponible, vendre Pro hors ligne :

```text
BILLING_COOKIE_SECRET=<32+ caractères aléatoires>
MANUAL_LICENSES=true
BILLING_ENFORCEMENT=true
BILLING_SALES_EMAIL=<adresse de vente>
```

1. Encaisser par virement, Wise ou PayPal.
2. Émettre la clé :
   `BILLING_COOKIE_SECRET='<secret>' npm run license:issue -- --plan pro --days 30`
3. Envoyer la clé `DAHKA-...` au client.
4. Le client la colle sur `/pricing`, section « J'ai déjà un abonnement ».

La clé est signée en HMAC, expire et ne rappelle pas le prestataire. Elle n'est
pas révocable individuellement : changer le secret invalide toutes les clés.
Préférer des durées courtes. Le propriétaire reste responsable de la TVA, des
mentions légales et des factures. Voir `docs/MANUAL-LICENSES.md`.

Ce mode ne remplace pas Polar pour l'automatisation, les factures et le
renouvellement. Il permet d'encaisser dès maintenant sans attendre un compte
marchand.

## 6. Pricing et intégrité commerciale

- Le CTA principal est l'annuel ; le mensuel reste disponible.
- Chaque intervalle est rendu indépendamment : si le prix annuel manque, le
  checkout mensuel reste cliquable, et inversement.
- La remise annuelle affichée est calculée depuis le catalogue de prix, jamais
  codée en dur, et uniquement lorsque mensuel et annuel sont facturés dans la
  même devise.
- L'accueil expose un CTA Pro vers `/pricing#pro` et les erreurs de quota y
  renvoient directement, sans faire défiler tout le catalogue.
- Pro affiche la limite réelle (`PRO_DAILY_MESSAGES`) au lieu d'« illimité ».
- Business et Entreprise n'affichent plus « Accès API » : aucun endpoint client
  n'existe. Ne pas revendre cette capacité avant de l'avoir construite.
- L'essai n'est affiché que si `BILLING_TRIAL_DAYS > 0`.
- Tant que la facturation est fermée, Pro propose « être prévenu de l'ouverture »
  par e-mail si `BILLING_SALES_EMAIL` est défini ; sinon « bientôt disponible ».
  Cela conserve la demande sans encaisser prématurément.

## 7. SEO et acquisition

- `robots.txt` autorise les pages publiques et bloque `/api/`.
- `sitemap.xml` liste `/`, `/pricing`, `/transparence-affiliation`, `/produits`
  quand `CLIC_DINO_FEED_URL` est défini, et les quatre pages légales quand la
  configuration légale est complète.
- `SITE_URL` doit être défini au build Vercel : le sitemap et les URL canoniques
  sont générés à partir de cette valeur.
- Les pages légales et la transparence affiliation sont indexables ; la page
  organigramme reste en `noindex`.

## 8. Modèle de marge (hypothèses)

| Scénario | Brut | Frais Polar (~5 % + 0,50 $) | Coût IA 50 msg/j | Marge |
|---|---:|---:|---:|---:|
| Pro mensuel 9,99 € | 9,99 € | ~0,95 € | 1,82 € | ~7,2 € |
| Pro annuel 99 € | 99 € | ~5,40 € | 21,8 € | ~71,8 € |

Le plafond Pro de 100 messages/jour garde une marge positive selon le modèle du
dépôt. Sans Upstash, ce plafond dégrade ouvert : la marge n'est plus protégée.

## 9. Décisions propriétaire restantes

- **D1** : chatbot généraliste ou assistant d'achat Clic Dino.
- **D2** : réponses du modèle en anglais ou interface seule.
- **D3** : feed produit et programme d'affiliation réels.
- **D4** : TikTok lien en bio ou intégration API.
- **D5** : identité légale complète pour ouvrir les pages et vendre.

## 10. Ce qui reste interdit sans preuve

- Annoncer un revenu, une commission ou un partenariat non signé.
- Vendre l'accès API, le SSO ou des sièges d'équipe non implémentés.
- Activer `BILLING_ENABLED` avec un compte personnel ou un pays incohérent.
- Ajouter du cache au service worker sans versionnement ni rollback.

## 11. État vérifié au 2026-12-15

- La production `dahka-chatbot-repaired.vercel.app` sert le dernier commit de
  `main` ; `npm run verify:prod -- --expect-commit <sha> --chat` passe 18/18,
  chat inclus.
- `/api/billing/status` renvoie `{"plan":"free","billing":"disabled"}` :
  checkout et activation répondent `BILLING_NOT_CONFIGURED`.
- `/api/health` renvoie `manualLicenses:true` et `manualReady:false` : le mode
  licence manuelle est déclaré mais inutilisable sans `BILLING_COOKIE_SECRET`.
- La boutique `dahka-shop-store-2.myshopify.com` répond `HTTP 402 Unavailable
  Shop` sur `/products.json`, `/cart.js` et `/meta.json`. L'alias
  `ntuqtu-hc.myshopify.com` répond la même erreur.
- `npm run billing:preflight` reste bloqué par `BILLING_DISABLED`,
  `ENTITLEMENT_SECRET_MISSING`, `PROVIDER_NOT_CONFIGURED`,
  `WEBHOOK_NOT_CONFIGURED` et `LEGAL_NOT_CONFIGURED`.

Aucune de ces lignes ne peut être franchie par du code seul : il faut le compte
Polar (ou un autre prestataire), l'identité légale, le plan Shopify actif et les
accès Vercel. Le code accepte désormais un lancement avec un seul intervalle.
