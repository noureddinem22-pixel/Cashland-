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
| Entité en France / UE + Stripe France | Stripe Billing, Tax, Portal et cartes disponibles | Création de société, compte bancaire, TVA, comptabilité |
| Entité dans un autre pays supporté | Accès Stripe complet | Même obligations locales, transferts de fonds |
| Merchant of Record (Paddle, Lemon Squeezy) | Vend dans plus de pays sans entité Stripe | Frais plus élevés, moins de contrôle, migration du checkout |

Recommandation : ne pas activer `BILLING_ENABLED` avec un compte personnel ou un
pays incohérent avec l'entité qui facture. Choisir d'abord l'entité, puis créer le
compte Stripe dans ce pays.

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

## 5. Checklist avant production

- [ ] Entité et pays de facturation validés.
- [ ] Compte Stripe en mode live, KYC terminé.
- [ ] TVA / Stripe Tax configurés.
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
