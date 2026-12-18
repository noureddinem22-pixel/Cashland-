# DAHKA Revenue Control Center

**Status: PREPARED — specification grounded in the existing revenue code. Not deployed.**

## Mission

Create one owner-only commercial control plane that records the complete revenue lifecycle:
lead → qualification → proposal → acceptance → delivery → invoice → payment received → support/renewal.

The dashboard must distinguish:
- **Pipeline**: estimated value of open opportunities; never revenue.
- **Signed**: accepted proposals; not necessarily invoiced or paid.
- **Invoiced**: issued invoices; not necessarily collected.
- **Collected**: payments confirmed by a provider or reconciled bank statement.
- **Contribution**: collected revenue less direct delivery, provider, AI, refund and payment costs.
- **Recurring revenue**: active recurring contracts only; exclude one-off work and unpaid trials.

## Existing verified building blocks

The `feat/services-revenue-channel` branch already contains:
- Public services page at `/services`.
- Service lead form posting to `/api/leads`.
- Fail-closed lead delivery: `LEADS_WEBHOOK_URL` is required.
- Service price book in `lib/services/offers.js`:
  - `diagnostic`: €49 one-off.
  - `automation`: €149 one-off.
  - `website`: €490 one-off.
  - `maintenance`: €49/month.
- Revenue unit-economics helpers in `lib/revenue/model.js`.
- Scenario script `npm run revenue:model`.
- Tests for lead validation, offers and revenue calculations.

These are catalogue prices in code, not proof of customer demand, signed orders, payments or profitability. Reconfirm whether the price scope, VAT wording, delivery time and exclusions are commercially and legally appropriate before publishing.

## Architecture

### Phase 1 — reliable capture (no payment automation)

1. Keep the public lead form and same-origin protections.
2. Route leads to a dedicated CRM/webhook endpoint over HTTPS.
3. Require consent for the requested follow-up; store timestamp, source, offer, consent text/version and request ID.
4. Use idempotency key = request ID; reject duplicate ingestion.
5. Store only necessary contact data. Define retention and deletion procedures.
6. Notify the owner; do not send automated marketing without a valid legal basis and unsubscribe mechanism.
7. Add a manual stage workflow: new, qualified, meeting, proposal, won, lost, delivery, closed.
8. Keep payment status separate from sales stage.

### Phase 2 — owner-only control center

Suggested routes:
- `/admin/revenue` — overview.
- `/admin/revenue/leads` — pipeline.
- `/admin/revenue/offers` — versioned offer book.
- `/admin/revenue/proposals` — quote status.
- `/admin/revenue/invoices` — invoice status and reconciliation.
- `/admin/revenue/metrics` — cohort and margin analysis.

**Security gate:** do not implement a public or guessable admin route. Before any dashboard is exposed, add authenticated owner identity, MFA or a strong identity provider, server-side authorization on every read/write, CSRF/origin protection, audit logs, rate limits and tenant isolation. The current lead webhook and internal AI token are not an owner login system. No secrets in browser code.

### Phase 3 — source of truth

Use PostgreSQL transactions and migrations. Minimum entities:
- `organizations` — customer/company record.
- `contacts` — minimum contact details and consent.
- `leads` — source, requested offer, status, owner, timestamps.
- `opportunities` — qualified scope, probability, expected close date.
- `offer_versions` — immutable price/scope/version history.
- `proposals` — quote reference, amount, currency, expiry, acceptance evidence.
- `deliverables` — scope, due date, acceptance and completion proof.
- `invoices` — legal invoice number, issue/due date, amount and status.
- `payments` — provider reference, amount, currency, received date, refunds.
- `cost_entries` — direct labour, AI, hosting, payment and subcontractor costs.
- `audit_events` — actor, action, entity, timestamp, request ID.

Constraints:
- Unique provider event IDs and invoice references.
- Store money in integer minor units with explicit ISO currency.
- Never edit a sent invoice; issue a credit note/correction through the compliant accounting process.
- Keep immutable audit events.
- Use UTC timestamps; display Europe/Paris.
- Encrypt sensitive data at rest where supported; never log tokens, payment details or unnecessary personal data.

### KPI definitions

- Leads = unique valid leads received during the period.
- Qualified rate = qualified leads / valid leads.
- Proposal rate = proposals sent / qualified leads.
- Win rate = accepted proposals / proposals sent.
- Average order value = signed one-off contract value / signed one-off contracts.
- Collected revenue = confirmed settled payments − refunds, excluding amounts not yet received.
- Contribution = collected revenue − direct delivery costs − provider fees − attributable AI/hosting costs.
- MRR = normalized monthly value of active recurring contracts; do not include one-off sales.
- DSO = average days between invoice issue and collection.
- CAC = attributable acquisition spend / new paying customers.

Show numerator, denominator, date range and data source beside every rate. Display “not enough data” instead of a fabricated percentage when the denominator is zero.

## Controls and acceptance criteria

- Default to read-only reporting.
- All edits require an authenticated owner and an audit event.
- No automatic charges, refunds, invoices, emails or contract acceptance.
- Payment status is never inferred from a lead or a checkout redirect.
- Every metric is reproducible from source records.
- Backup and restore tested before production.
- Unit tests for money rounding, duplicate webhook delivery, status transitions, access control and tenant isolation.
- Integration tests for lead capture → CRM → proposal → invoice → reconciled payment.
- Security tests for unauthenticated access, IDOR, CSRF, replay and rate limiting.

## Delivery sequence

1. **P0 — sell and deliver manually:** verify the service catalogue, contact channel, legal identity, quote and invoicing workflow.
2. **P1 — CRM capture:** persist valid leads with consent and idempotency.
3. **P2 — owner dashboard:** only after auth and database migrations pass.
4. **P3 — payment reconciliation:** sandbox first; live only after legal/tax/provider checks and explicit owner approval.
5. **P4 — recurring contracts and retention:** reminders and renewals only after consent, legal review and tested cancellation paths.

## Current blockers to resolve

- Legal entity and mandatory legal-page fields are incomplete in the revenue playbook.
- Lead delivery is unavailable until a real `LEADS_WEBHOOK_URL` and token are configured.
- The connected Stripe account was identified as test mode; it is not evidence of live payment capability.
- Shopify store health and ownership mapping need re-verification before counting Clic Dino sales.
- No verified CRM database or authenticated owner dashboard is established by this specification.

**Release rule:** keep this work PREPARED until migrations, tests, security review, owner access and production smoke tests are evidenced.
