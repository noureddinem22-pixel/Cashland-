# International monetization — market rollout

This plan turns the 34-currency price book in `lib/billing/pricing.js` into an ordered
rollout. A currency is **chargeable locally only if a provider price/product ID exists**
for it (`STRIPE_PRICE_PRO_<INTERVAL>_<CUR>` or `POLAR_PRODUCT_PRO_<INTERVAL>_<CUR>`).
Without that ID the page still shows the local price but charges in the default currency.

Check the current state any time:

```bash
npm run pricing:coverage                       # all currencies
npm run pricing:coverage -- --currencies eur,usd,gbp,aed,dzd
npm run pricing:coverage -- --provider polar
```

The tool prints a per-currency table and the exact env keys still missing.

## Wave 1 — Eurozone (default, live first)

| Currency | Monthly | Yearly |
| --- | ---: | ---: |
| EUR | 9,99 € | 99,00 € |

- Default currency (`BILLING_CURRENCY=eur`, `BILLING_DEFAULT_COUNTRY=FR`).
- Provider key: `STRIPE_PRICE_PRO_MONTHLY` / `STRIPE_PRICE_PRO_YEARLY` (un-suffixed).
- Status: **PREPARED** — needs provider credentials only.
- Tax: EU VAT via Stripe Tax (`STRIPE_AUTOMATIC_TAX=true`) or Polar MoR.

## Wave 2 — Hard-currency English + CHF

| Currency | Monthly | Yearly |
| --- | ---: | ---: |
| USD | 10,99 $ | 109,00 $ |
| GBP | 8,99 £ | 89,00 £ |
| CHF | 9,99 CHF | 99,00 CHF |
| CAD | 14,99 $ | 149,00 $ |
| AUD | 16,99 $ | 169,00 $ |
| NZD | 17,99 $ | 179,00 $ |

- Keys: `STRIPE_PRICE_PRO_MONTHLY_USD`, `…_GBP`, `…_CHF`, `…_CAD`, `…_AUD`, `…_NZD`
  (and `_YEARLY`). Same pattern for Polar.
- Status: **PREPARED** — each currency needs its own provider price.

## Wave 3 — Gulf (high ARPU)

| Currency | Monthly | Yearly |
| --- | ---: | ---: |
| AED | 39,99 | 399,00 |
| SAR | 39,99 | 399,00 |
| QAR | 39,99 | 399,00 |
| KWD | 3,500 | 35,000 |
| BHD | 4,500 | 45,000 |
| OMR | 4,500 | 45,000 |
| JOD | 79,99 | 799,00 |

- KWD/BHD/OMR are 3-decimal currencies (`formatMoney` already handles them).
- Status: **PREPARED**. Tax/VAT-GST varies per GCC state — confirm with an accountant.

## Wave 4 — Maghreb (needs a merchant of record)

| Currency | Monthly | Yearly |
| --- | ---: | ---: |
| DZD | 1 499 | 14 990 |
| MAD | 99,00 | 990,00 |
| TND | 29,999 | 299,990 |

- Stripe cannot onboard Algeria; use **Polar** (`BILLING_PROVIDER=polar`,
  `POLAR_PRODUCT_PRO_MONTHLY_DZD`, …).
- Status: **BLOCKED** on a Polar account and DZD payout confirmation.

## Wave 5 — Long tail

INR, PKR, BRL, MXN, ZAR, NGN, KES, XOF, EGP, TRY, PLN, SEK, DKK, NOK, CZK, HUF, RON.
Enable each only when a local provider price exists and payment rails in that market are
confirmed. Status: **UNKNOWN** until validated per market.

## Go-live sequence per market

1. Create the provider price for the currency/interval (sandbox first):
   - Stripe: `npm run stripe:setup -- --currencies=<cur> --apply`
   - Polar: `npm run polar:setup -- --currencies=<cur> --apply`
   `polar:setup --all` keeps the products it created when one currency is
   rejected; it prints a `FAILED` list so the market can be retried alone.
2. Add `STRIPE_PRICE_PRO_MONTHLY_<CUR>` / `_YEARLY_<CUR>` (or `POLAR_PRODUCT_…`).
3. `npm run pricing:coverage -- --currencies <cur>` → must show **YES**.
4. `npm run billing:preflight -- --check-provider` → provider IDs verified live.
5. Confirm tax treatment for that country.
6. Only then market the price in that currency.

## Guardrails

- Never charge a local amount without a matching provider price.
- Never convert with live FX: the price book holds commercial price points.
- Do not enable `BILLING_ENABLED` until the entity/MoR and tax settings are confirmed.
- Sandbox only until the legal identity exists.
