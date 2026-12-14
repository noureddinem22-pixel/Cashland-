# Monétisation DAHKA — état, options et mise en service

> Guide détaillé par marché, fiscalité et go-live :
> [`MONETIZATION_INTERNATIONAL.md`](./MONETIZATION_INTERNATIONAL.md).

## 1. État actuel

- Plan gratuit actif, sans paiement.
- Stripe désactivé (`BILLING_ENABLED` absent).
- `/pricing` affiche Free / Pro / Business / Enterprise et un sélecteur de
  devise. Le checkout renvoie `BILLING_NOT_CONFIGURED` tant que Stripe n'est
  pas configuré.
- Aucun paiement réel, aucun abonnement actif, aucune clé Stripe dans le dépôt.

## 2. Ce qui est livré dans le code

| Domaine | Fichier | Fonction |
|---|---|---|
| Plans | `lib/billing/plans.js` | Free / Pro / Business / Enterprise, features et limites |
| Prix locaux | `lib/billing/pricing.js` | Catalogue multi-devises, pays, locales, fallback |
| Entitlements | `lib/billing/entitlement.js` | Cookie HMAC v1/v2, features, limites, grâce, essai |
| Cycle de vie | `lib/billing/lifecycle.js` | Actif, essai, `past_due`, annulation, remboursement |
| Webhooks | `lib/billing/webhooks.js` | Vérification HMAC Stripe et mapping d'événements |
| Idempotence | `lib/billing/event-store.js` | `SET NX EX` Upstash, dégradation ouverte |
| Factures | `app/api/billing/invoices/route.js` | Liste des factures Stripe du client |
| UI | `app/pricing/*` | Prix local, sélecteur de devise, FR/EN/AR, factures |

Les anciens cookies d'entitlement v1 restent valides. Les nouveaux cookies v2
transportent le plan, la devise, le pays, l'intervalle, l'essai, la grâce et les
limites.

## 3. Blocage principal : pays marchand Stripe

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

## 4. Prix internationaux

Le catalogue contient des prix locaux explicites (EUR, USD, GBP, CHF, CAD, AUD,
NZD, AED, SAR, QAR, KWD, BHD, OMR, JOD, TND, MAD, DZD, EGP, INR, PKR, BRL, MXN,
ZAR, NGN, KES, XOF, TRY, PLN, SEK, DKK, NOK, CZK, HUF, RON).

Un prix n'est facturé que si le prix Stripe correspondant existe :

```text
STRIPE_PRICE_PRO_MONTHLY          # devise par défaut
STRIPE_PRICE_PRO_YEARLY
STRIPE_PRICE_PRO_MONTHLY_USD
STRIPE_PRICE_PRO_YEARLY_USD
STRIPE_PRICE_PRO_MONTHLY_GBP
...
```

Sans prix local, la page affiche le prix de la devise par défaut et indique que
la facturation reste dans cette devise. Aucun taux de change n'est inventé et
aucun montant local n'est débité sans prix Stripe.

## 5. Plafond Pro et marge

Le code applique un plafond Pro quotidien :

- `PRO_DAILY_MESSAGES` (défaut `100`).
- Compteur serveur dans Upstash Redis REST :
  `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`.
- Sans Upstash, le plafond Pro **dégrade ouvert** : le Worker reste la limite
  dure. C'est volontaire pour ne pas couper les clients Pro pendant une panne du
  store.

Modèle de coût (à revérifier avant lancement) :

| Scénario Pro 9,99 EUR | Coût IA / mois | Marge nette avant fiscalité |
|---|---:|---:|
| 50 msg/jour (1 500) | 1,82 EUR | 7,46 EUR (74,7 %) |
| 100 msg/jour (3 000) | 3,64 EUR | 5,64 EUR (56,5 %) |
| 200 msg/jour (6 000) | 19,08 EUR | −9,80 EUR (perte) |

Le plafond de 100 messages/jour garde une marge positive. Le plan gratuit doit
rester plafonné et le Worker doit rester la limite dure anti-abus.

## 6. Préparer Stripe Sandbox

1. Créer un compte Stripe dans le pays de l'entité.
2. Activer le mode test.
3. Créer deux prix récurrents par devise vendue : mensuel et annuel.
4. Renseigner dans l'environnement de staging uniquement :

```text
BILLING_ENABLED=true
BILLING_ENFORCEMENT=true
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PRICE_PRO_MONTHLY=price_...
STRIPE_PRICE_PRO_YEARLY=price_...
STRIPE_PRICE_PRO_MONTHLY_USD=price_...
STRIPE_PRICE_PRO_YEARLY_USD=price_...
STRIPE_WEBHOOK_SECRET=whsec_...
BILLING_COOKIE_SECRET=<32+ caractères aléatoires>
BILLING_SITE_URL=https://<staging>
BILLING_DEFAULT_COUNTRY=FR
BILLING_DEFAULT_LOCALE=fr-FR
BILLING_TRIAL_DAYS=0
BILLING_GRACE_DAYS=3
BILLING_SALES_EMAIL=<adresse commerciale>
STRIPE_AUTOMATIC_TAX=true
STRIPE_TAX_ID_COLLECTION=true
STRIPE_BILLING_ADDRESS_COLLECTION=required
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

6. Enregistrer le webhook Stripe sur
   `https://<staging>/api/billing/webhooks` pour les événements du cycle de vie.
7. Tester le parcours avec la carte test `4242 4242 4242 4242`.
8. Vérifier :
   - `/api/billing/status` passe à `pro` après retour Stripe ;
   - le quota gratuit renvoie `QUOTA_EXCEEDED` ;
   - le plafond Pro renvoie `PRO_QUOTA_EXCEEDED` au-delà de la limite ;
   - le portail client `/api/billing/portal` s'ouvre ;
   - `/api/billing/invoices` retourne les factures ;
   - un webhook signé répond `200`, un webhook rejoué répond `duplicate:true` ;
   - l'annulation Stripe repasse le plan à `free` à la fin de période.

## 7. Checklist avant production

- [ ] Entité et pays de facturation validés.
- [ ] Compte Stripe en mode live, KYC terminé.
- [ ] TVA / Stripe Tax configurés.
- [ ] Prix live créés et montants affichés alignés pour chaque devise vendue.
- [ ] `BILLING_COOKIE_SECRET` ≥ 32 caractères, stocké hors du dépôt.
- [ ] `STRIPE_WEBHOOK_SECRET` configuré et endpoint enregistré.
- [ ] Upstash configuré et testé.
- [ ] Portail client activé dans le dashboard Stripe.
- [ ] Factures, mentions légales et droit de rétractation validés.
- [ ] Test Sandbox complet avec carte test.
- [ ] Rollback : désactiver `BILLING_ENABLED` remet le service en gratuit.
- [ ] Aucun paiement réel avant validation explicite.

## 8. Décision actuelle

**NO-GO commercial** tant que l'entité, la fiscalité, le Sandbox et le plafond Pro
ne sont pas validés. Le code est prêt ; le blocage est juridique et opérationnel.
