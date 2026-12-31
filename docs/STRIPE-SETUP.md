# Stripe setup

This is the fastest supported path to real online revenue. The application already
implements Stripe Checkout, the return flow, subscription status, the customer
portal, invoices and signed webhooks.

## 1. Check Stripe eligibility

Stripe requires the merchant entity to be in a supported country. Algeria is not in
Stripe's country list. Do not enable live billing with an Algerian entity; use a
supported entity or Polar instead.

Use a **test key** (`sk_test_...`) first. The preflight reports `STRIPE_TEST_MODE`
when a test key is configured, so a test launch cannot be mistaken for a live one.

## 2. Create the product and prices from the catalogue

```bash
STRIPE_SECRET_KEY=sk_test_... npm run stripe:setup
```

Dry run prints what would be created. Apply:

```bash
STRIPE_SECRET_KEY=sk_test_... npm run stripe:setup -- --apply
```

The script:

- finds or creates the `DAHKA Pro` product;
- creates monthly and yearly recurring prices from `lib/billing/pricing.js`;
- maps the price-book label `monthly`/`yearly` to Stripe's `recurring.interval`
  `month`/`year`, so a rerun matches the existing price instead of duplicating it;
- reuses an existing active price with the same interval, currency and amount;
- prints the exact environment variables to copy.

Example output:

```text
STRIPE_PRICE_PRO_MONTHLY=price_...
STRIPE_PRICE_PRO_YEARLY=price_...
```

### Multiple currencies

Generate prices for several markets in one run:

```bash
STRIPE_SECRET_KEY=sk_test_... npm run stripe:setup -- --currencies=eur,usd,gbp,aed,dzd --apply
# every price-book currency:
STRIPE_SECRET_KEY=sk_test_... npm run stripe:setup -- --all --apply
```

Each non-default currency gets `STRIPE_PRICE_PRO_<INTERVAL>_<CUR>`; the default
currency keeps the un-suffixed key. Confirm coverage with `npm run pricing:coverage`.

For another currency:

```bash
STRIPE_SECRET_KEY=sk_test_... npm run stripe:setup -- --apply --currency=usd
```

This prints `STRIPE_PRICE_PRO_MONTHLY_USD` and `STRIPE_PRICE_PRO_YEARLY_USD`.
`BILLING_CURRENCY` remains the default currency.

### Tax-inclusive or tax-exclusive prices

Set `STRIPE_TAX_BEHAVIOR` before creating prices:

```bash
# Prices include VAT/sales tax (common for EU B2C display)
STRIPE_TAX_BEHAVIOR=inclusive npm run stripe:setup -- --currencies=eur --apply
# Prices exclude tax; Stripe Tax adds it at checkout
STRIPE_TAX_BEHAVIOR=exclusive npm run stripe:setup -- --currencies=usd --apply
```

The setup script only reuses an existing price whose `tax_behavior` matches.
`billing:preflight -- --check-provider` verifies the same value on every configured
price. Leave the variable unset to keep Stripe's `unspecified` default.

## 3. Create the webhook

In Stripe, add an endpoint:

```text
https://<your-domain>/api/billing/webhooks
```

Subscribe to:

```text
checkout.session.completed
customer.subscription.created
customer.subscription.updated
customer.subscription.deleted
customer.subscription.paused
customer.subscription.trial_will_end
invoice.paid
invoice.payment_failed
charge.refunded
```

Copy the signing secret to `STRIPE_WEBHOOK_SECRET`.

The route verifies the `stripe-signature` header, uses Upstash `SET NX EX` for
idempotence, stores the raw event when accounts are enabled, and sends lifecycle
e-mails when e-mail is configured.

## 4. Configure Vercel

Minimum live configuration:

```text
BILLING_ENABLED=true
BILLING_PROVIDER=stripe
BILLING_ENFORCEMENT=true
BILLING_COOKIE_SECRET=<32+ random characters>
STRIPE_SECRET_KEY=sk_live_...
STRIPE_PRICE_PRO_MONTHLY=price_...
STRIPE_PRICE_PRO_YEARLY=price_...
STRIPE_WEBHOOK_SECRET=whsec_...
BILLING_SITE_URL=https://<your-domain>
BILLING_SALES_EMAIL=<sales address>
STRIPE_AUTOMATIC_TAX=true
```

Plus the six `LEGAL_*` values and, for the Pro daily cap, Upstash.

## 5. Enable the customer portal

In the Stripe dashboard, activate the customer portal. `/api/billing/portal`
creates a portal session for a customer with an active entitlement. Without this,
the "Manage subscription" action returns `PORTAL_FAILED`.

## 6. Verify before opening sales

```bash
npm run billing:preflight -- --check-provider
```

The provider check reads each configured price and fails on an unreadable or
inactive price, a one-off price, a wrong recurring interval, a wrong currency, or
a unit amount that does not match the price book. Then run a real test purchase
with a Stripe test card:

```text
4242 4242 4242 4242
```

Confirm:

1. `/api/billing/return` activates Pro;
2. the entitlement cookie is `HttpOnly`;
3. `/api/billing/status` returns Pro;
4. `/api/billing/portal` opens;
5. `/api/billing/invoices` lists the test invoice;
6. a duplicate webhook returns `duplicate: true`.

## 7. Switch to live

Replace `sk_test_...` with `sk_live_...`, create the live webhook, and repeat the
preflight. Keep `STRIPE_AUTOMATIC_TAX=true` only after tax registrations are
configured in Stripe Tax.

## Revenue notes

- The annual price is the primary CTA: `STRIPE_PRICE_PRO_YEARLY`.
- Promotion codes are enabled in Checkout.
- The Pro daily cap is real (`PRO_DAILY_MESSAGES`, default 100); do not advertise
  unlimited usage.
- `BILLING_TRIAL_DAYS` adds a Stripe trial. Keep it explicit in the pricing copy.
- `BILLING_GRACE_DAYS` keeps `past_due` access alive before downgrading.
