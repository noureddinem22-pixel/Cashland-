# Premier euro en 48 heures — runbook d'exécution

Objectif : encaisser la première vente du chatbot DAHKA sans attendre un compte
marchand. Ce runbook ne dépend que de deux choses que vous seul pouvez fournir :
votre identité légale et la clé privée Ed25519 qui émet les licences. Le quota
gratuit et les licences n'ont besoin d'aucun secret serveur.

État mesuré le 2026-12-19 sur `main` (commit `2926975`) :

| Contrôle                        | Résultat                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------- |
| `npm test`                      | 689 tests, 686 pass, 0 fail, 3 skip (intégration sans base)                  |
| `npm run test:e2e`              | 36/36 (Desktop Chrome + Pixel 5)                                             |
| `npm run test:coverage`         | 94,53 % lignes / 84,27 % branches / 94,52 % fonctions                        |
| `npm run lint`                  | propre                                                                       |
| `npm run build`                 | succès                                                                       |
| `npm run verify:prod -- --chat` | 18/18 sur `dahka-chatbot-repaired.vercel.app`, chat `SMOKE_OK`               |
| Quota gratuit                   | actif : 5 messages HTTP 200, 6e HTTP 429 `QUOTA_EXCEEDED`                    |
| Chemin licence manuelle         | validé de bout en bout (Ed25519, activation, statut, altération, expiration) |
| `npm run billing:preflight`     | BLOCKED uniquement par les six `LEGAL_*`                                     |

Rien dans ce runbook n'est une prévision de revenu. Ce sont des actions et des
portes de vérification.

## Déjà déployé pour le revenu

- `/pricing?currency=aed` (ou `usd`, `gbp`, `dzd`) ouvre directement le prix
  local ; le sélecteur garde le paramètre dans l'URL, donc un lien de campagne
  reste partageable.
- Les leads Pro/Business/Enterprise et `order_intent` portent `currency` et
  `country` : le funnel est segmenté par marché.
- `/pricing` affiche « Comment commander » en FR/EN/AR quand la licence
  manuelle est le seul chemin ouvert.
- `dahka.app_runs` (migration `0004`) et `lib/apps/runs.js` sont prêts et testés
  en RLS, mais restent inactifs sans base PostgreSQL et session authentifiée.

Deux réglages changent le plus la conversion, sans toucher au code :
`MANUAL_ORDER_URL` (lien de paiement direct) et `BILLING_WHATSAPP_NUMBER`.

---

## T+0 → T+5 min — Allumer le tunnel gratuit → payant (0 €, secret gratuit)

Mesuré le 2026-12-16 après déploiement : cinq messages consécutifs depuis le
même navigateur renvoient HTTP 200, le sixième renvoie HTTP 429
`QUOTA_EXCEEDED`. Le quota gratuit est actif sans secret serveur : le cookie de
quota utilise un secret public de repli, donc c'est un plafond souple qu'un
visiteur peut remettre à zéro en effaçant ses cookies. Le limiteur du Worker
reste la limite dure.

```bash
# optionnel : rend le cookie de quota infalsifiable
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

```json
{
  "env": {
    "BILLING_ENFORCEMENT": "true"
  }
}
```

Avec les licences Ed25519, aucun secret n'est nécessaire : les clés Pro sont
vérifiées depuis leur cookie HttpOnly et le quota gratuit utilise un secret
public de repli. Ce quota reste un plafond souple par navigateur ; un
`BILLING_COOKIE_SECRET` de 32+ caractères rend seulement le cookie infalsifiable.

Vérification : `/api/health` doit renvoyer `"billing": {"enforcement": true}`, et
`npm run verify:prod` ne doit plus afficher l'avertissement
`tunnel de conversion`. Sans `UPSTASH_*`, le plafond Pro dégrade à ouvert et seul
le limiteur du Worker reste la limite dure : c'est acceptable, le quota gratuit
reste, lui, appliqué par cookie.

---

## T+0 → T+30 min — Identité légale et clé Ed25519

Les six valeurs `LEGAL_*` sont obligatoires. Tant qu'elles manquent :
`/confidentialite`, `/cgv` et `/mentions-legales` renvoient 404, le formulaire de
leads reste inactif, et vendre serait illégal.

Renseignez-les dans `vercel.json` (versionné, non secret) ou dans Vercel →
Settings → Environment Variables. Les six valeurs sont obligatoires ; aucune
n'est présente dans `vercel.json` aujourd'hui.

```json
{
  "env": {
    "LEGAL_ENTITY_NAME": "<raison sociale exacte>",
    "LEGAL_ENTITY_ADDRESS": "<adresse d'immatriculation complète>",
    "LEGAL_CONTACT_EMAIL": "<adresse de contact légale>",
    "LEGAL_PUBLICATION_DIRECTOR": "<nom du directeur de publication>",
    "LEGAL_HOST_NAME": "<hébergeur>",
    "LEGAL_HOST_ADDRESS": "<adresse de l'hébergeur>",
    "BILLING_SALES_EMAIL": "<adresse de vente>"
  }
}
```

`BILLING_SALES_EMAIL` peut rester vide : l'adresse `LEGAL_CONTACT_EMAIL` sert
automatiquement d'adresse de vente, donc les six `LEGAL_*` suffisent à activer le
lien de commande et les contacts Business/Enterprise.

Optionnel mais attendu pour une vente B2B en France : `LEGAL_ENTITY_FORM`,
`LEGAL_SIRET`, `LEGAL_VAT`, `LEGAL_COUNTRY`, `LEGAL_UPDATED_AT`.

Générez la paire Ed25519 (une seule fois, puis conservez la clé privée hors
ligne) :

```bash
npm run license:keygen
# copier la clé publique affichée dans vercel.json → MANUAL_LICENSE_PUBLIC_KEY
# sauvegarder .secrets/manual-license-private.key dans un gestionnaire de secrets
# vérifier que la clé privée correspond à la clé publique déployée
npm run license:doctor -- --private-key .secrets/manual-license-private.key
```

État au 2026-12-31 : la paire a été tournée parce que la clé privée de l'époque
était perdue. La clé publique correspondante est dans `vercel.json`, la clé
privée vit hors du dépôt, et `npm run license:doctor` affiche `Pair: MATCH`.
Ne tournez plus la paire sans raison : chaque rotation invalide toutes les
licences déjà émises avec la précédente. `npm run revenue:flow` doit alors
afficher `34/34 devises encaissables (manuel 34)`.

## T+30 → T+60 min — Activer le chemin manuel

```bash
MANUAL_LICENSES=true
BILLING_ENFORCEMENT=true
MANUAL_LICENSE_PUBLIC_KEY=<clé publique affichée par license:keygen>
BILLING_SALES_EMAIL=<adresse de vente>
BILLING_SITE_URL=https://dahka-chatbot-repaired.vercel.app
```

En production au 2026-12-19, `MANUAL_LICENSES`, `BILLING_ENFORCEMENT`, la clé
publique et une adresse de vente sont déjà dans `vercel.json`. Remplacez
l'adresse par une adresse de domaine quand elle existe.

`BILLING_ENABLED` reste à `false` : le chemin manuel ne fait aucun appel
prestataire et n'a besoin d'aucune clé Stripe ou Polar.

## Combien de clients pour un objectif de revenu

Scénario calculé depuis le livre de prix réel (`npm run revenue:model -- --cost 1.5
--fixed 50`), pas une prévision : un abonné Pro annuel rapporte 9,12 €/mois
(99 €/an), avec 1,50 € de coût par abonné et 50 € de coût fixe mensuel.

| Objectif ARR | Abonnés Pro équivalents |      MRR |
| ------------ | ----------------------: | -------: |
| 10 000 €     |                      92 |    834 € |
| 100 000 €    |                     915 |  8 345 € |
| 1 000 000 €  |                   9 140 | 83 448 € |

Le passage à l'échelle n'est donc pas un problème de code : à 0,5 % de
conversion visiteur → payant, 1 M€ d'ARR demande environ 1,8 million de
visiteurs qualifiés par an. Les leviers code sont déjà en place (34 devises,
essai gratuit, prépayé annuel, CTA manuel e-mail/Gmail/copie/WhatsApp, funnel
mesuré) ; les deux leviers restants sont l'identité légale et un compte
prestataire, qui appartiennent au propriétaire.

`BILLING_ENFORCEMENT=true` suffit avec une clé publique Ed25519 : le quota
gratuit s'applique et les clés Pro sont reconnues sans secret serveur. Sans
`BILLING_COOKIE_SECRET`, le cookie de quota utilise un secret public de repli ;
c'est un plafond souple, remis à zéro en effaçant les cookies. Le limiteur du
Worker reste la limite dure.

Redéployez pour que Vercel prenne les variables (merge sur `main`, ou
`vercel --prod`). Les variables d'environnement ne sont pas lues à chaud.

## T+60 → T+90 min — Portes de vérification

Aucune vente avant que ces cinq commandes passent :

```bash
npm run check:env                 # doit accepter les 6 LEGAL_*
npm run billing:preflight         # doit afficher MANUAL_ONLY, 0 blocker
npm run license:doctor -- --private-key .secrets/manual-license-private.key  # Pair: MATCH
npm run revenue:readiness         # "Manual license ready: YES"
curl -s -o /dev/null -w '%{http_code}\n' https://<domaine>/confidentialite  # 200
```

Si `billing:preflight` reste rouge, le message nomme la variable exacte. Ne
contournez pas la porte : chaque blocker correspond à un risque juridique ou
technique réel.

## T+90 min → T+24 h — Vendre

Le produit est le plan Pro (cap réel `PRO_DAILY_MESSAGES`, pas « illimité »).
Le paiement se fait hors plateforme (virement, Wise, PayPal), puis vous émettez
la clé :

```bash
npm run license:doctor -- --private-key .secrets/manual-license-private.key
npm run license:issue -- \
  --private-key .secrets/manual-license-private.key \
  --plan pro --days 365
```

Sortie attendue :

```
Plan: pro
Expires: 2027-12-16T...
License: DAHKA2-...
Activate at: https://dahka-chatbot-repaired.vercel.app/pricing#license
```

`license:issue` refuse d'afficher une clé Ed25519 qui ne se vérifie pas avec
`MANUAL_LICENSE_PUBLIC_KEY` : une clé émise est donc utilisable sur le site.
Envoyez la clé et le lien d'activation au client ; il la colle sur `/pricing`
(panneau licence) et `/api/billing/activate` la revérifie avant d'accorder
l'accès. En mode manuel, la carte Pro affiche d'abord le prix annuel, la formule
par défaut de la commande. Sans `DATABASE_URL`, la vente n'est pas inscrite au
journal de facturation : pour tenir une comptabilité, ajoutez
`--invoice --amount <centimes> --email <client>` avec `DATABASE_URL` configuré,
puis exportez avec `npm run accounting:export`.

Deux règles à ne jamais oublier :

- La clé est un jeton porteur. Ne la publiez pas, ne la loguez pas.
- La clé privée Ed25519 ne doit jamais être commitée ni stockée dans Vercel.
  Pour révoquer toutes les licences, tournez la paire et remplacez la clé
  publique dans `vercel.json`.
- `BILLING_COOKIE_SECRET` rend le cookie de quota infalsifiable et reste requis
  pour les anciennes clés HMAC ; il n'est plus requis pour le quota ni pour les
  clés Ed25519.

## T+24 → T+48 h — Automatiser avec Polar

Stripe ne peut pas onboarder une entité algérienne. Polar est le marchand de
record recommandé : il gère la TVA et les reversements.

1. Créez un compte Polar et confirmez le pays de versement et les réglages
   fiscaux dans le dashboard.
2. Créez un produit récurrent par devise et par intervalle, puis notez les IDs.
3. Renseignez les variables, puis vérifiez la couverture :

```bash
BILLING_ENABLED=true
BILLING_PROVIDER=polar
POLAR_ACCESS_TOKEN=polar_oat_...
POLAR_PRODUCT_PRO_MONTHLY=<uuid>
POLAR_PRODUCT_PRO_YEARLY=<uuid>
POLAR_WEBHOOK_SECRET=whsec_...
POLAR_API_BASE=https://api.polar.sh
```

```bash
npm run pricing:coverage -- --currencies eur,usd,dzd   # doit afficher YES
npm run billing:preflight -- --check-provider          # IDs vérifiés en direct
```

Chaque devise réellement vendue exige son propre ID produit
(`POLAR_PRODUCT_PRO_<INTERVAL>_<CUR>`). Ne facturez jamais un montant local sans
prix prestataire correspondant.

## Après le premier euro

- Activez Upstash (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) pour que
  le plafond Pro quotidien soit réellement appliqué ; sinon seul le limiteur du
  Worker protège.
- Activez les e-mails transactionnels (`EMAILS_ENABLED`, `EMAIL_WEBHOOK_URL`,
  `EMAIL_FROM`) pour la relance d'échec de paiement et la récupération.
- N'ouvrez `/produits` qu'une fois la boutique Clic Dino rouverte et le stock
  vérifié par SKU (`CLIC_DINO_FEED_URL`, `CLIC_DINO_FEED_CURRENCY`).

## Erreurs fréquentes

| Symptôme                             | Cause                                 | Correction                             |
| ------------------------------------ | ------------------------------------- | -------------------------------------- |
| `LEGAL_NOT_CONFIGURED`               | une des 6 valeurs manque              | `npm run check:env` nomme la variable  |
| `ENTITLEMENT_SECRET_MISSING`         | secret absent ou < 32 caractères      | régénérer et redéployer                |
| Clé refusée après déploiement        | secret différent entre environnements | un seul secret par environnement vendu |
| `/confidentialite` en 404            | variables non redéployées             | redéployer, puis re-tester             |
| `BILLING_NOT_CONFIGURED` au checkout | `BILLING_ENABLED=false`               | attendu en mode manuel                 |
