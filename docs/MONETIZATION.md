# Monétisation DAHKA — état, options et mise en service

## 1. État actuel

- Plan gratuit actif, sans paiement.
- Stripe désactivé (`BILLING_ENABLED` absent).
- `/pricing` affiche Gratuit / Pro, mais le checkout renvoie
  `BILLING_NOT_CONFIGURED`.
- Aucun paiement réel, aucun abonnement actif, aucune clé Stripe dans le dépôt.

## 2. Blocage principal : pays marchand Stripe

Stripe n'accepte pas un marchand établi en Algérie. Le code ne peut pas corriger
ce point. Trois options réalistes :

| Option | Avantages | Contraintes |
|---|---|---|
| **Polar** (recommandé) | Merchant of Record, TVA gérée, licence keys, payout Algérie via Stripe Connect Express | Compte à créer, KYC, frais 5 % + 0,50 $ |
| Entité en France / UE + Stripe France | Stripe Billing, Tax, Portal et cartes disponibles | Création de société, compte bancaire, TVA, comptabilité |
| Entité dans un autre pays supporté | Accès Stripe complet | Même obligations locales, transferts de fonds |
| Paddle | Merchant of Record, payout virement/Payoneer | Frais 5 % + 0,50 $, moins de contrôle |
| Chargily (clients algériens) | CIB/EDAHABIA, prix en DZD | Cartes internationales annoncées « bientôt » |

Lemon Squeezy est en cours d'arrêt : ne pas l'utiliser pour un nouveau lancement.
Stripe Managed Payments, son successeur, exige un compte Stripe éligible, donc pas
l'Algérie sans entité.

Recommandation : ne pas activer `BILLING_ENABLED` avec un compte personnel ou un
pays incohérent avec l'entité qui facture. Choisir d'abord le fournisseur (Polar
pour l'Algérie, Stripe seulement avec une entité dans un pays supporté), puis créer
le compte et les produits dans ce pays.

## 3. Plafond Pro et marge

Le code applique maintenant un plafond Pro quotidien :

- `PRO_DAILY_MESSAGES` (défaut `100`).
- Compteur serveur dans Upstash Redis REST :
  `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`.
- Sans Upstash, le plafond Pro **dégrade ouvert** : le Worker reste la limite dure.
  C'est volontaire pour ne pas couper les clients Pro pendant une panne du store.

Modèle de coût (à revérifier avant lancement) :

| Scénario Pro 9,99 EUR | Coût IA / mois | Marge nette avant fiscalité |
|---|---:|---:|
| 50 msg/jour (1 500) | 1,82 EUR | 7,46 EUR (74,7 %) |
| 100 msg/jour (3 000) | 3,64 EUR | 5,64 EUR (56,5 %) |
| 200 msg/jour (6 000) | 19,08 EUR | −9,80 EUR (perte) |

Le plafond de 100 messages/jour garde une marge positive. Le plan gratuit doit
rester plafonné et le Worker doit rester la limite dure anti-abus.

## 4. Préparer Stripe Sandbox

1. Créer un compte Stripe dans le pays de l'entité.
2. Activer le mode test.
3. Créer deux prix récurrents : mensuel et annuel, dans la devise de vente.
4. Renseigner dans l'environnement de staging uniquement :

```text
BILLING_ENABLED=true
BILLING_ENFORCEMENT=true
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PRICE_PRO_MONTHLY=price_...
STRIPE_PRICE_PRO_YEARLY=price_...
BILLING_COOKIE_SECRET=<32+ caractères aléatoires>
BILLING_SITE_URL=https://<staging>
STRIPE_AUTOMATIC_TAX=true
PRO_DAILY_MESSAGES=100
UPSTASH_REDIS_REST_URL=https://<staging>.upstash.io
UPSTASH_REDIS_REST_TOKEN=<token>
```

5. Vérifier les prix sans créer de paiement :

```bash
curl --fail --silent --show-error \
  -u "$STRIPE_SECRET_KEY:" \
  "https://api.stripe.com/v1/prices/$STRIPE_PRICE_PRO_MONTHLY"
```

6. Tester le parcours avec la carte test `4242 4242 4242 4242`.
7. Vérifier :
   - `/api/billing/status` passe à `pro` après retour Stripe ;
   - le quota gratuit renvoie `QUOTA_EXCEEDED` ;
   - le plafond Pro renvoie `PRO_QUOTA_EXCEEDED` au-delà de la limite ;
   - le portail client `/api/billing/portal` s'ouvre ;
   - l'annulation Stripe repasse le plan à `free`.

## 4 bis. Préparer Polar (recommandé pour l'Algérie)

1. Créer une organisation Polar et terminer le KYC (payout Stripe Connect Express).
2. Créer deux produits récurrents (mensuel et annuel) et récupérer leurs IDs.
3. Créer un token d'accès organisation (`POLAR_ACCESS_TOKEN`).
4. Configurer le webhook vers `/api/billing/webhook` et copier le secret `whsec_...`.
5. Renseigner l'environnement :

```text
BILLING_ENABLED=true
BILLING_PROVIDER=polar
BILLING_ENFORCEMENT=true
POLAR_ACCESS_TOKEN=polar_oat_...
POLAR_PRODUCT_PRO_MONTHLY=<uuid>
POLAR_PRODUCT_PRO_YEARLY=<uuid>
POLAR_API_BASE=https://sandbox-api.polar.sh
POLAR_WEBHOOK_SECRET=whsec_...
BILLING_COOKIE_SECRET=<32+ caractères aléatoires>
BILLING_SITE_URL=https://<staging>
PRO_DAILY_MESSAGES=100
```

6. Tester avec le sandbox Polar, puis passer `POLAR_API_BASE` à
   `https://api.polar.sh` et les IDs de production.
7. Vérifier le retour checkout (`checkout_id`), `/api/billing/status`, le portail
   client et l'activation par clé `DAHKA-...`.

## 5. Checklist avant production

- [ ] Entité et pays de facturation validés.
- [ ] Compte du fournisseur (Polar ou Stripe) en mode live, KYC terminé.
- [ ] TVA gérée par le merchant of record ou Stripe Tax configurés.
- [ ] Webhook Polar signé (si `BILLING_PROVIDER=polar`).
- [ ] Prix live créés et montants affichés alignés.
- [ ] `BILLING_COOKIE_SECRET` ≥ 32 caractères, stocké hors du dépôt.
- [ ] Upstash configuré et testé.
- [ ] Webhook Stripe (si activé) signé et idempotent.
- [ ] Portail client activé dans le dashboard Stripe.
- [ ] Test Sandbox complet avec carte test.
- [ ] Rollback : désactiver `BILLING_ENABLED` remet le service en gratuit.
- [ ] Aucun paiement réel avant validation explicite.

## 6. Décision actuelle

**NO-GO commercial** tant que l'entité, la fiscalité, le Sandbox et le plafond Pro
ne sont pas validés. Le code est prêt ; le blocage est juridique et opérationnel.
