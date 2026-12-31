export function createAccountsRepository({ getPool }) {
  if (typeof getPool !== "function") {
    throw new TypeError("getPool must be a function");
  }

  function query(sql, params) {
    return getPool().query(sql, params);
  }

  return {
    async recordWebhookEvent({ id, type, payload }) {
      const result = await query(
        `insert into dahka_billing.webhook_events (id, type, payload)
         values ($1, $2, $3::jsonb)
         on conflict (id) do nothing`,
        [id, type, JSON.stringify(payload)],
      );
      return result.rowCount === 1;
    },

    async upsertCustomer({ email, provider, providerCustomerId }) {
      const result = await query(
        `insert into dahka_billing.customers (email, provider, provider_customer_id)
         values ($1, $2, $3)
         on conflict (provider, provider_customer_id) do update
           set email = excluded.email,
               updated_at = now()
         returning id, email, provider, provider_customer_id`,
        [email, provider, providerCustomerId],
      );
      return result.rows[0] ?? null;
    },

    async upsertSubscription({
      customerId,
      provider,
      providerSubscriptionId,
      status,
      priceId = null,
      currentPeriodEnd = null,
      lastEventAt = null,
    }) {
      const result = await query(
        `insert into dahka_billing.subscriptions
           (customer_id, provider, provider_subscription_id, status, price_id, current_period_end, last_event_at)
         values ($1, $2, $3, $4, $5, $6, $7)
         on conflict (provider, provider_subscription_id) do update
           set customer_id = excluded.customer_id,
               status = excluded.status,
               price_id = excluded.price_id,
               current_period_end = excluded.current_period_end,
               last_event_at = excluded.last_event_at,
               updated_at = now()
           where dahka_billing.subscriptions.last_event_at is null
              or excluded.last_event_at is null
              or excluded.last_event_at >= dahka_billing.subscriptions.last_event_at
         returning id, customer_id, provider, provider_subscription_id, status, last_event_at`,
        [
          customerId,
          provider,
          providerSubscriptionId,
          status,
          priceId,
          currentPeriodEnd,
          lastEventAt,
        ],
      );
      return result.rows[0] ?? null;
    },

    async upsertLicenseKey({
      customerId,
      provider,
      providerKeyId,
      keyPrefix = null,
      status = "granted",
      revokedAt = null,
    }) {
      const result = await query(
        `insert into dahka_billing.license_keys
           (customer_id, provider, provider_key_id, key_prefix, status, revoked_at)
         values ($1, $2, $3, $4, $5, $6)
         on conflict (provider, provider_key_id) do update
           set customer_id = excluded.customer_id,
               key_prefix = coalesce(excluded.key_prefix, license_keys.key_prefix),
               status = excluded.status,
               revoked_at = excluded.revoked_at
         returning id, customer_id, provider, provider_key_id, status`,
        [customerId, provider, providerKeyId, keyPrefix, status, revokedAt],
      );
      return result.rows[0] ?? null;
    },

    async getCustomerByProviderId({ provider, providerCustomerId }) {
      const result = await query(
        `select id, email, provider, provider_customer_id
           from dahka_billing.customers
          where provider = $1 and provider_customer_id = $2
          limit 1`,
        [provider, providerCustomerId],
      );
      return result.rows[0] ?? null;
    },

    async getSubscriptionAccess({ provider, providerSubscriptionId }) {
      const result = await query(
        `select s.status,
                s.price_id,
                s.current_period_end,
                c.id as customer_id,
                c.email,
                c.provider_customer_id
           from dahka_billing.subscriptions s
           join dahka_billing.customers c on c.id = s.customer_id
          where s.provider = $1 and s.provider_subscription_id = $2
          limit 1`,
        [provider, providerSubscriptionId],
      );
      return result.rows[0] ?? null;
    },

    async updateSubscriptionStatus({
      provider,
      providerSubscriptionId,
      status,
      currentPeriodEnd,
      lastEventAt = null,
    }) {
      const result = await query(
        `update dahka_billing.subscriptions
            set status = $3,
                current_period_end = coalesce($4, current_period_end),
                last_event_at = coalesce($5, last_event_at),
                updated_at = now()
          where provider = $1 and provider_subscription_id = $2
            and ($5::timestamptz is null
                 or last_event_at is null
                 or $5 >= last_event_at)
          returning id, customer_id, provider, provider_subscription_id, status, last_event_at`,
        [provider, providerSubscriptionId, status, currentPeriodEnd ?? null, lastEventAt],
      );
      return result.rows[0] ?? null;
    },

    async listSubscriptionsDueForDunning({ cooldownHours = 72, limit = 25 } = {}) {
      const result = await query(
        `select s.provider,
                s.provider_subscription_id,
                s.status,
                s.last_dunning_at,
                c.email
           from dahka_billing.subscriptions s
           join dahka_billing.customers c on c.id = s.customer_id
          where s.status = 'past_due'
            and c.email is not null
            and (s.last_dunning_at is null
                 or s.last_dunning_at < now() - make_interval(hours => $1))
          order by s.last_dunning_at nulls first
          limit $2`,
        [cooldownHours, limit],
      );
      return result.rows;
    },

    async markDunningSent({ provider, providerSubscriptionId }) {
      const result = await query(
        `update dahka_billing.subscriptions
            set last_dunning_at = now(),
                updated_at = now()
          where provider = $1 and provider_subscription_id = $2
          returning id`,
        [provider, providerSubscriptionId],
      );
      return result.rows[0] ?? null;
    },

    async getAccessByProviderCustomerId({ provider, providerCustomerId }) {
      const customer = await query(
        `select id, email, provider, provider_customer_id
           from dahka_billing.customers
          where provider = $1 and provider_customer_id = $2
          limit 1`,
        [provider, providerCustomerId],
      );
      const row = customer.rows[0];
      if (!row) return null;

      const [subscriptions, licenseKeys] = await Promise.all([
        query(
          `select provider_subscription_id, status, price_id, current_period_end
             from dahka_billing.subscriptions
            where customer_id = $1
            order by updated_at desc`,
          [row.id],
        ),
        query(
          `select provider_key_id, key_prefix, status, revoked_at
             from dahka_billing.license_keys
            where customer_id = $1
            order by created_at desc`,
          [row.id],
        ),
      ]);

      return {
        customer: row,
        subscriptions: subscriptions.rows,
        licenseKeys: licenseKeys.rows,
      };
    },

    async recordInvoice({
      provider,
      providerInvoiceId,
      customerId = null,
      status,
      currency = null,
      amountPaid = null,
      amountDue = null,
      issuedAt = null,
      periodEnd = null,
      fiscalYear,
    }) {
      if (!provider || !providerInvoiceId) {
        throw new TypeError("provider and providerInvoiceId are required");
      }
      const pool = getPool();
      if (typeof pool.connect !== "function") {
        throw new TypeError("pool.connect is required to record an invoice");
      }
      const year = Number.isInteger(fiscalYear)
        ? fiscalYear
        : new Date(issuedAt ?? Date.now()).getUTCFullYear();

      const client = await pool.connect();
      try {
        await client.query("begin");
        // Allocating the counter first serialises same-year writers, so two
        // deliveries can never hand out the same fiscal number.
        const counter = await client.query(
          `insert into dahka_billing.invoice_counters (fiscal_year, next_sequence)
           values ($1, 2)
           on conflict (fiscal_year) do update
             set next_sequence = dahka_billing.invoice_counters.next_sequence + 1
           returning next_sequence - 1 as sequence`,
          [year],
        );
        const sequence = counter.rows[0]?.sequence;
        if (!Number.isInteger(sequence)) {
          throw new Error("INVOICE_SEQUENCE_UNAVAILABLE");
        }

        const existing = await client.query(
          `select *
             from dahka_billing.invoice_ledger
            where provider = $1 and provider_invoice_id = $2
            limit 1`,
          [provider, providerInvoiceId],
        );
        if (existing.rows[0]) {
          await client.query("rollback");
          return { invoice: existing.rows[0], created: false };
        }

        const invoiceNumber = `DAHKA-${year}-${String(sequence).padStart(4, "0")}`;
        const inserted = await client.query(
          `insert into dahka_billing.invoice_ledger
             (provider, provider_invoice_id, customer_id, invoice_number,
              fiscal_year, sequence, status, currency, amount_paid, amount_due,
              provider_period_end, issued_at)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, coalesce($12, now()))
           returning *`,
          [
            provider,
            providerInvoiceId,
            customerId,
            invoiceNumber,
            year,
            sequence,
            status,
            currency,
            amountPaid,
            amountDue,
            periodEnd,
            issuedAt,
          ],
        );
        await client.query("commit");
        return { invoice: inserted.rows[0], created: true };
      } catch (error) {
        try {
          await client.query("rollback");
        } catch {
          // The connection may already be gone; its transaction rolls back too.
        }
        throw error;
      } finally {
        if (typeof client.release === "function") client.release();
      }
    },

    async listInvoices({ fiscalYear = null } = {}) {
      const pool = getPool();
      const { rows } = await pool.query(
        `select invoice_number, issued_at, fiscal_year, sequence, provider,
                provider_invoice_id, status, currency, amount_paid, amount_due,
                customer_id, recorded_at
           from dahka_billing.invoice_ledger
          where ($1::int is null or fiscal_year = $1)
          order by fiscal_year, sequence`,
        [Number.isInteger(fiscalYear) ? fiscalYear : null],
      );
      return rows;
    },

    // Idempotent on (provider, provider_charge_id): a replay or a second partial
    // refund updates the same row with the greatest cumulative refunded amount,
    // so the refund ledger can never double-count a charge.
    async recordRefund({
      provider,
      providerChargeId,
      providerRefundId = null,
      customerId = null,
      amount,
      amountRefunded,
      currency = null,
      fullRefund = false,
      providerCreatedAt = null,
    }) {
      if (!provider || !providerChargeId) {
        throw new TypeError("provider and providerChargeId are required");
      }
      const pool = getPool();
      const { rows } = await pool.query(
        `insert into dahka_billing.refunds
           (provider, provider_charge_id, provider_refund_id, customer_id,
            amount, amount_refunded, currency, full_refund, provider_created_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, coalesce($9, now()))
         on conflict (provider, provider_charge_id) do update
           set amount_refunded = greatest(
                 dahka_billing.refunds.amount_refunded,
                 excluded.amount_refunded
               ),
               full_refund = dahka_billing.refunds.full_refund or excluded.full_refund,
               provider_refund_id = coalesce(
                 excluded.provider_refund_id,
                 dahka_billing.refunds.provider_refund_id
               ),
               currency = coalesce(excluded.currency, dahka_billing.refunds.currency),
               customer_id = coalesce(
                 excluded.customer_id,
                 dahka_billing.refunds.customer_id
               )
         returning *, (xmax = 0) as created`,
        [
          provider,
          providerChargeId,
          providerRefundId,
          customerId,
          Number.isInteger(amount) ? amount : 0,
          Number.isInteger(amountRefunded) ? amountRefunded : 0,
          currency,
          Boolean(fullRefund),
          providerCreatedAt,
        ],
      );
      const row = rows[0] || null;
      return { refund: row, created: Boolean(row?.created) };
    },

    async listRefunds({ limit = 5000 } = {}) {
      const pool = getPool();
      const capped = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 10000) : 5000;
      const { rows } = await pool.query(
        `select provider, provider_charge_id, amount, amount_refunded,
                currency, full_refund, recorded_at
           from dahka_billing.refunds
          order by recorded_at desc
          limit $1`,
        [capped],
      );
      return rows;
    },

    async findCustomersByEmail({ email }) {
      const result = await query(
        `select id, email, provider
           from dahka_billing.customers
          where lower(email) = lower($1)`,
        [email],
      );
      return result.rows;
    },

    async hasRecentRecoveryToken({ customerId, since }) {
      const result = await query(
        `select 1
           from dahka_billing.recovery_tokens
          where customer_id = $1 and created_at > $2
          limit 1`,
        [customerId, since],
      );
      return result.rowCount === 1;
    },

    async createRecoveryToken({ customerId, tokenHash, expiresAt }) {
      // A new request invalidates the previous unused links so only the latest
      // e-mail can be used.
      await query(
        `update dahka_billing.recovery_tokens
            set used_at = now()
          where customer_id = $1 and used_at is null`,
        [customerId],
      );
      const result = await query(
        `insert into dahka_billing.recovery_tokens (customer_id, token_hash, expires_at)
         values ($1, $2, $3)
         returning id`,
        [customerId, tokenHash, expiresAt],
      );
      return result.rows[0]?.id ?? null;
    },

    async consumeRecoveryToken({ tokenHash }) {
      // Single statement so two concurrent clicks cannot both consume the token.
      const result = await query(
        `update dahka_billing.recovery_tokens
            set used_at = now()
          where token_hash = $1
            and used_at is null
            and expires_at > now()
          returning customer_id`,
        [tokenHash],
      );
      return result.rows[0]?.customer_id ?? null;
    },

    async getAccessByCustomerId({ customerId }) {
      const customer = await query(
        `select id, email, provider, provider_customer_id
           from dahka_billing.customers
          where id = $1
          limit 1`,
        [customerId],
      );
      const row = customer.rows[0];
      if (!row) return null;
      const subscriptions = await query(
        `select provider, provider_subscription_id, status, price_id, current_period_end
           from dahka_billing.subscriptions
          where customer_id = $1
          order by updated_at desc`,
        [customerId],
      );
      return { customer: row, subscriptions: subscriptions.rows };
    },

    async countSubscriptionsByStatus() {
      const pool = getPool();
      const { rows } = await pool.query(
        `select status, count(*)::int as count
           from dahka_billing.subscriptions
          group by status
          order by status`,
      );
      return rows;
    },
  };
}
