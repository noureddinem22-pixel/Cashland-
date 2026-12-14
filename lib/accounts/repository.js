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
    }) {
      const result = await query(
        `insert into dahka_billing.subscriptions
           (customer_id, provider, provider_subscription_id, status, price_id, current_period_end)
         values ($1, $2, $3, $4, $5, $6)
         on conflict (provider, provider_subscription_id) do update
           set customer_id = excluded.customer_id,
               status = excluded.status,
               price_id = excluded.price_id,
               current_period_end = excluded.current_period_end,
               updated_at = now()
         returning id, customer_id, provider, provider_subscription_id, status`,
        [customerId, provider, providerSubscriptionId, status, priceId, currentPeriodEnd],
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
               key_prefix = excluded.key_prefix,
               status = excluded.status,
               revoked_at = excluded.revoked_at
         returning id, customer_id, provider, provider_key_id, status`,
        [customerId, provider, providerKeyId, keyPrefix, status, revokedAt],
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
  };
}
