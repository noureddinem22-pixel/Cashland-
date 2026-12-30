# DAHKA FINANCE — ledger summary

`GET /api/finance/summary` returns a read-only, per-currency summary of the
billing ledger. It is the data source a finance dashboard can trust because it
reads stored rows only; it never estimates.

## Auth and gating

- Bearer token `LEADS_ADMIN_TOKEN` (or `ADMIN_API_TOKEN`), 16+ chars, through
  `authenticateLeadsAdmin`. Missing token → `503 LEADS_ADMIN_NOT_CONFIGURED`;
  wrong token → `401 UNAUTHORIZED`.
- `ACCOUNTS_ENABLED=true` and `DATABASE_URL` are required. Without them the route
  fails closed with `503 FINANCE_NOT_CONFIGURED` instead of inventing numbers.
- `Cache-Control: no-store`, `X-Request-Id` on every response.

## Shape

```json
{
  "currencies": [
    {
      "currency": "EUR",
      "invoiceCount": 3,
      "billedCents": 14700,
      "paidCents": 9800,
      "dueCents": 4900,
      "refundCount": 1,
      "refundedCents": 2500,
      "netCents": 7300
    }
  ],
  "counts": {
    "invoices": 3,
    "refunds": 1,
    "activeSubscriptions": 2,
    "canceledSubscriptions": 1,
    "subscriptions": 3
  },
  "proven": true,
  "mixedCurrencies": false,
  "generatedAt": "2026-12-30T20:00:00.000Z"
}
```

## Rules

- Money stays in the exact minor unit of each provider currency. **No
  cross-currency total is ever produced**: `currencies` is a list, not a sum.
  `mixedCurrencies` tells the caller that more than one currency is present.
- `proven` is `true` only when a non-zero `paidCents` exists. An empty ledger
  returns `proven: false`, which is the honest answer, not a fabricated zero.
- Negative or non-integer amounts are neutralised to `0`; an unknown currency
  code is bucketed as `UNKNOWN` rather than dropped.
- `netCents = paidCents - refundedCents` per currency.
- Refunds come from `dahka_billing.refunds` (see `docs/STRIPE-WEBHOOKS.md`);
  invoices from `dahka_billing.invoice_ledger`.

## CLI

`npm run finance:report` prints the same summary from the command line (needs
`DATABASE_URL`); `-- --json` prints the raw JSON. It reuses
`summarizeFinance` + `formatFinanceReport`, so the CLI, the API and any future
dashboard cannot diverge. Amounts print with the currency's real exponent:
`5000` XOF is `5 000 F CFA` (no decimals), `3500` KWD is `3,500 KWD` (three
decimals), `4900` EUR is `49,00 €`.

## Limits

- Read-only. No export, no PDF, no accounting package claim.
- The provider still issues the legal invoice; this ledger stores references and
  amounts.
- It is not a replacement for `/api/revenue/flow`, which reports _configuration_
  readiness (what could be sold), not stored money.
