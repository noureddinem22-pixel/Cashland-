# Premier euro en 48 heures — runbook d'exécution

Objectif : encaisser la première vente du chatbot DAHKA sans attendre un compte
marchand. Ce runbook ne dépend que de trois choses que vous seul pouvez fournir :
votre identité légale, une adresse de vente et 32 caractères aléatoires.

État mesuré le 2026-12-15 sur `main` (`e190526`) :

| Contrôle | Résultat |
| --- | --- |
| `npm test` | 530 tests, 528 pass, 0 fail, 2 skip (PostgreSQL absent) |
| `npm run lint` | propre |
| `npm run build` | succès |
| `npm run verify:prod -- --chat` | 17/17 sur `dahka-chatbot-repaired.vercel.app` |
| Chemin licence manuelle | validé de bout en bout (clé, mauvais secret, altération, expiration) |
| `npm run billing:preflight` | BLOCKED (4 blockers, tous côté propriétaire) |

Rien dans ce runbook n'est une prévision de revenu. Ce sont des actions et des
portes de vérification.

---

## T+0 → T+30 min — Identité légale et secret

Les six valeurs `LEGAL_*` sont obligatoires. Tant qu'elles manquent :
`/confidentialite`, `/cgv` et `/mentions-legales` renvoient 404, le formulaire de
leads reste inactif, et vendre serait illégal.

```bash
# À renseigner dans Vercel → Settings → Environment Variables (Production)
LEGAL_ENTITY_NAME=<raison sociale exacte>
LEGAL_ENTITY_ADDRESS=<adresse d'immatriculation complète>
LEGAL_CONTACT_EMAIL=<adresse de contact légale>
LEGAL_PUBLICATION_DIRECTOR=<nom du directeur de publication>
LEGAL_HOST_NAME=Vercel Inc.
LEGAL_HOST_ADDRESS=440 N Barranca Ave #4133, Covina, CA 91723, USA
```

Optionnel mais attendu pour une vente B2B en France : `LEGAL_ENTITY_FORM`,
`LEGAL_SIRET`, `LEGAL_VAT`, `LEGAL_COUNTRY`, `LEGAL_UPDATED_AT`.

Générez le secret d'entitlement (une seule fois, puis conservez-le) :

```bash
node -e 'console.log(require("node:crypto").randomBytes(32).toString("base64url"))'
```

## T+30 → T+60 min — Activer le chemin manuel

```bash
MANUAL_LICENSES=true
BILLING_COOKIE_SECRET=<les 32+ caractères générés ci-dessus>
BILLING_SALES_EMAIL=<adresse de vente>
BILLING_ENFORCEMENT=true
SITE_URL=https://dahka-chatbot-repaired.vercel.app
```

`BILLING_ENABLED` reste à `false` : le chemin manuel ne fait aucun appel
prestataire et n'a besoin d'aucune clé Stripe ou Polar.

Redéployez pour que Vercel prenne les variables (merge sur `main`, ou
`vercel --prod`). Les variables d'environnement ne sont pas lues à chaud.

## T+60 → T+90 min — Portes de vérification

Aucune vente avant que ces quatre commandes passent :

```bash
npm run check:env                 # doit accepter les 6 LEGAL_*
npm run billing:preflight         # doit afficher MANUAL_ONLY, 0 blocker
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
BILLING_COOKIE_SECRET=<secret> npm run license:issue -- --plan pro --days 365
```

Sortie attendue :

```
Plan: pro
Expires: 2027-12-15T...
License: DAHKA-...
```

Envoyez la clé au client ; il la colle sur `/pricing` (panneau licence) et
`/api/billing/activate` la revérifie avant d'accorder l'accès. Sans
`DATABASE_URL`, la vente n'est pas inscrite au journal de facturation : pour
tenir une comptabilité, ajoutez `--invoice --amount <centimes> --email <client>`
avec `DATABASE_URL` configuré, puis exportez avec `npm run accounting:export`.

Deux règles à ne jamais oublier :

- La clé est un jeton porteur. Ne la publiez pas, ne la loguez pas.
- Faire tourner `BILLING_COOKIE_SECRET` invalide toutes les clés et tous les
  cookies d'entitlement déjà émis.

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

| Symptôme | Cause | Correction |
| --- | --- | --- |
| `LEGAL_NOT_CONFIGURED` | une des 6 valeurs manque | `npm run check:env` nomme la variable |
| `ENTITLEMENT_SECRET_MISSING` | secret absent ou < 32 caractères | régénérer et redéployer |
| Clé refusée après déploiement | secret différent entre environnements | un seul secret par environnement vendu |
| `/confidentialite` en 404 | variables non redéployées | redéployer, puis re-tester |
| `BILLING_NOT_CONFIGURED` au checkout | `BILLING_ENABLED=false` | attendu en mode manuel |
