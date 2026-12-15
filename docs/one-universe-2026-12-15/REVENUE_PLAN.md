# REVENUE_PLAN — DAHKA Billing & monétisation

Date : 2026-12-15. Aucun paiement réel, aucun revenu simulé.

## 1. État réel de DAHKA Billing (`Cashland-`)

| Brique | Implémenté | Testé | Activé prod |
| --- | --- | --- | --- |
| Abstraction fournisseur (`lib/billing/provider.js`) | Oui | Oui | — |
| Stripe (checkout, return, status, portal, invoices) | Oui | Oui | **Non** (`BILLING_ENABLED` off) |
| Polar (MoR, Standard Webhooks) | Oui | Oui | Non |
| Licences manuelles (`MANUAL_LICENSES`) | Oui | Oui | Partiel (`manualLicenses:true`, `manualReady:false`) |
| Entitlements signés HMAC | Oui | Oui | — |
| Quotas (free/pro via Upstash) | Oui | Oui | Non (Upstash absent → dégrade ouvert) |
| Persistance accounts (`dahka_billing`) | Oui | Oui (test en transaction) | Non (`ACCOUNTS_ENABLED` off) |
| Emails transactionnels | Oui | Oui | Non (`EMAILS_ENABLED` off) |

**Preuve prod** (`/api/health`) : `billing:{ manualLicenses:true, manualReady:false }`.

## 2. Plans (catalogue `lib/billing/plans.js`)

- **Free** : quota quotidien (défaut 5/j, `FREE_DAILY_MESSAGES`).
- **Pro** : cap quotidien réel (`PRO_DAILY_MESSAGES`, défaut 100) — jamais « illimité ».
- **Business** : 500/j (limite de plan).
- **Enterprise** : pas de cap applicatif (`null`) — seul le Worker limite.

Prix = points locaux (`lib/billing/pricing.js`), pas de conversion FX live. Montant facturé = IDs Stripe/Polar. Devises locales gagnent sur l'override d'affichage.

## 3. Chemin de lancement (à exécuter par le propriétaire)

1. Renseigner `BILLING_COOKIE_SECRET` (≥ 32 car.), les 6 `LEGAL_*`, `BILLING_SALES_EMAIL`.
2. `npm run stripe:setup -- --apply` en **mode test** → produit + prix mensuel/annuel.
3. `npm run billing:preflight -- --check-provider` → doit passer (recurring, interval, devise, montant).
4. Test bout-en-bout **sandbox** : checkout test → webhook signé → order réglée → entitlement → livraison → remboursement/révocation. Données de test uniquement.
5. Test sauvegarde/restauration base + RLS sur base jetable.
6. Seulement ensuite : `BILLING_ENABLED=true` en production.

> Alternative sans Stripe/Polar : `MANUAL_LICENSES=true` + secret + email de vente/leads (preflight `MANUAL_ONLY`). Les clés manuelles ne sont pas renouvelables/révocables individuellement.

## 4. Marchés FR / EN / AR

- Copy FR/EN/AR dans `lib/billing/messages.js` (parité testée) ; sélecteur de langue pricing dédié.
- Attention : le **modèle répond en FR/Darija**, pas en anglais — la copy EN ne doit pas promettre des réponses anglaises.
- Stripe : l'entité marchande doit être dans un pays supporté (**l'Algérie n'y figure pas**) → vérifier le pays fiscal avant d'activer. Polar = MoR adapté aux payouts algériens.
- TVA : `STRIPE_AUTOMATIC_TAX` off par défaut ; traitement fiscal par offre/pays à valider (franchise en base côté FR selon audit NEXUS).

## 5. CRM & suivi commercial

- Leads : `/api/leads` (fail-closed sans `LEADS_WEBHOOK_URL`), formulaire Pro seulement si leads + legal configurés, sinon `mailto:`.
- Attribution : cookie `dahka_attribution` (UTM/ref sanitizés) → metadata Stripe/Polar pour segmenter campagne/offre.
- **Aucun CRM externe connecté et vérifié** dans cette session. Le webhook de leads peut alimenter un CRM, mais l'intégration n'est pas prouvée.

## 6. Mesure coûts IA / marges / conversions

- Événements funnel first-party : `landing_view`, `pricing_view` (avec `billing_ready`, `checkout_available`), CTA Pro.
- Coûts IA : dépendent du Worker Cloudflare (modèle + rate-limit) ; **pas de mesure de coût unitaire par message** implémentée dans l'app.
- Marge/remboursement : projection `customers`/`subscriptions`/`license_keys` via webhooks ; réconciliation payout **non** implémentée côté app.
- **Aucun revenu, client ou conversion n'est affirmé** : billing est off.

## 7. Verdict revenu

- **Prêt au code** : oui (billing complet, testé, fail-closed).
- **Prêt au lancement commercial** : **NON** — secret, legal, test sandbox bout-en-bout et sauvegarde non prouvés (voir BLOCKERS.md / FINAL_GO_NO_GO.md).
