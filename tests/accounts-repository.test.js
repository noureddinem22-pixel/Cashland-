import test from "node:test";
import assert from "node:assert/strict";
import { createAccountsRepository } from "../lib/accounts/repository.js";

function makePool(responses = []) {
  const calls = [];
  let index = 0;
  return {
    calls,
    query: async (sql, params) => {
      calls.push({ sql, params });
      const next = responses[index++];
      if (next instanceof Error) throw next;
      return next ?? { rows: [], rowCount: 0 };
    },
  };
}

test("createAccountsRepository requires a pool factory", () => {
  assert.throws(() => createAccountsRepository({}), TypeError);
});

test("recordWebhookEvent inserts once and reports duplicates", async () => {
  const pool = makePool([
    { rowCount: 1, rows: [] },
    { rowCount: 0, rows: [] },
  ]);
  const repository = createAccountsRepository({ getPool: () => pool });
  const payload = { type: "subscription.created", data: { id: "sub_1" } };

  assert.equal(
    await repository.recordWebhookEvent({
      id: "msg_1",
      type: "subscription.created",
      payload,
    }),
    true,
  );
  assert.equal(
    await repository.recordWebhookEvent({
      id: "msg_1",
      type: "subscription.created",
      payload,
    }),
    false,
  );

  assert.match(pool.calls[0].sql, /insert into dahka_billing\.webhook_events/);
  assert.match(pool.calls[0].sql, /on conflict \(id\) do nothing/);
  assert.deepEqual(pool.calls[0].params.slice(0, 2), ["msg_1", "subscription.created"]);
  assert.deepEqual(JSON.parse(pool.calls[0].params[2]), payload);
});

test("upsertCustomer returns the persisted row", async () => {
  const row = {
    id: "cus_1",
    email: "user@example.com",
    provider: "polar",
    provider_customer_id: "polar_cus_1",
  };
  const pool = makePool([{ rows: [row], rowCount: 1 }]);
  const repository = createAccountsRepository({ getPool: () => pool });

  const result = await repository.upsertCustomer({
    email: "user@example.com",
    provider: "polar",
    providerCustomerId: "polar_cus_1",
  });

  assert.deepEqual(result, row);
  assert.match(pool.calls[0].sql, /on conflict \(provider, provider_customer_id\)/);
  assert.deepEqual(pool.calls[0].params, ["user@example.com", "polar", "polar_cus_1"]);
});

test("upsertSubscription defaults optional fields to null", async () => {
  const pool = makePool([{ rows: [{ id: "sub_row" }], rowCount: 1 }]);
  const repository = createAccountsRepository({ getPool: () => pool });

  const result = await repository.upsertSubscription({
    customerId: "cus_1",
    provider: "polar",
    providerSubscriptionId: "sub_1",
    status: "active",
  });

  assert.deepEqual(result, { id: "sub_row" });
  assert.deepEqual(pool.calls[0].params, [
    "cus_1",
    "polar",
    "sub_1",
    "active",
    null,
    null,
    null,
  ]);
  assert.match(
    pool.calls[0].sql,
    /excluded\.last_event_at >= dahka_billing\.subscriptions\.last_event_at/,
  );
});

test("upsertLicenseKey defaults to a granted key", async () => {
  const pool = makePool([{ rows: [{ id: "key_row" }], rowCount: 1 }]);
  const repository = createAccountsRepository({ getPool: () => pool });

  await repository.upsertLicenseKey({
    customerId: "cus_1",
    provider: "polar",
    providerKeyId: "key_1",
  });

  assert.deepEqual(pool.calls[0].params, [
    "cus_1",
    "polar",
    "key_1",
    null,
    "granted",
    null,
  ]);
});

test("getAccessByProviderCustomerId returns null without a customer", async () => {
  const pool = makePool([{ rows: [], rowCount: 0 }]);
  const repository = createAccountsRepository({ getPool: () => pool });

  assert.equal(
    await repository.getAccessByProviderCustomerId({
      provider: "polar",
      providerCustomerId: "missing",
    }),
    null,
  );
  assert.equal(pool.calls.length, 1);
});

test("getAccessByProviderCustomerId joins subscriptions and license keys", async () => {
  const customer = {
    id: "cus_1",
    email: "user@example.com",
    provider: "polar",
    provider_customer_id: "polar_cus_1",
  };
  const pool = makePool([
    { rows: [customer], rowCount: 1 },
    { rows: [{ provider_subscription_id: "sub_1", status: "active" }] },
    { rows: [{ provider_key_id: "key_1", status: "granted" }] },
  ]);
  const repository = createAccountsRepository({ getPool: () => pool });

  const access = await repository.getAccessByProviderCustomerId({
    provider: "polar",
    providerCustomerId: "polar_cus_1",
  });

  assert.deepEqual(access, {
    customer,
    subscriptions: [{ provider_subscription_id: "sub_1", status: "active" }],
    licenseKeys: [{ provider_key_id: "key_1", status: "granted" }],
  });
  assert.equal(pool.calls.length, 3);
  assert.match(pool.calls[1].sql, /from dahka_billing\.subscriptions/);
  assert.match(pool.calls[2].sql, /from dahka_billing\.license_keys/);
});

test("repository surfaces database errors to the caller", async () => {
  const pool = makePool([new Error("db down")]);
  const repository = createAccountsRepository({ getPool: () => pool });

  await assert.rejects(
    () =>
      repository.recordWebhookEvent({
        id: "msg_1",
        type: "unknown",
        payload: {},
      }),
    /db down/,
  );
});

function makeTransactionalPool(responses = []) {
  const calls = [];
  const client = {
    query: async (sql, params) => {
      calls.push({ sql, params });
      if (/^(begin|commit|rollback)$/i.test(String(sql).trim())) {
        return { rows: [], rowCount: 0 };
      }
      const next = responses.shift();
      if (next instanceof Error) throw next;
      return next ?? { rows: [], rowCount: 0 };
    },
    release() {
      calls.push({ release: true });
    },
  };
  return {
    calls,
    connect: async () => client,
  };
}

test("recordInvoice allocates a gap-free yearly number", async () => {
  const pool = makeTransactionalPool([
    { rows: [{ sequence: 7 }], rowCount: 1 },
    { rows: [], rowCount: 0 },
    {
      rows: [{ invoice_number: "DAHKA-2026-0007", sequence: 7 }],
      rowCount: 1,
    },
  ]);
  const repository = createAccountsRepository({ getPool: () => pool });

  const outcome = await repository.recordInvoice({
    provider: "stripe",
    providerInvoiceId: "in_1",
    customerId: "cust_1",
    status: "paid",
    currency: "eur",
    amountPaid: 1200,
    issuedAt: "2026-12-15T10:00:00.000Z",
  });

  assert.equal(outcome.created, true);
  assert.equal(outcome.invoice.invoice_number, "DAHKA-2026-0007");
  const insert = pool.calls.find((call) =>
    /insert into dahka_billing\.invoice_ledger/.test(call.sql),
  );
  assert.equal(insert.params[3], "DAHKA-2026-0007");
  assert.equal(insert.params[4], 2026);
  assert.equal(insert.params[5], 7);
  assert.ok(pool.calls.some((call) => /^commit$/i.test(call.sql)));
  assert.ok(pool.calls.some((call) => call.release === true));
});

test("recordInvoice returns an existing row without consuming a number", async () => {
  const pool = makeTransactionalPool([
    { rows: [{ sequence: 8 }], rowCount: 1 },
    { rows: [{ invoice_number: "DAHKA-2026-0002" }], rowCount: 1 },
  ]);
  const repository = createAccountsRepository({ getPool: () => pool });

  const outcome = await repository.recordInvoice({
    provider: "stripe",
    providerInvoiceId: "in_2",
    status: "paid",
  });

  assert.equal(outcome.created, false);
  assert.equal(outcome.invoice.invoice_number, "DAHKA-2026-0002");
  assert.ok(pool.calls.some((call) => /^rollback$/i.test(call.sql)));
  assert.equal(
    pool.calls.some((call) => /insert into dahka_billing\.invoice_ledger/.test(call.sql)),
    false,
  );
});

test("recordInvoice rolls back when the insert fails", async () => {
  const pool = makeTransactionalPool([
    { rows: [{ sequence: 1 }], rowCount: 1 },
    { rows: [], rowCount: 0 },
    new Error("insert failed"),
  ]);
  const repository = createAccountsRepository({ getPool: () => pool });

  await assert.rejects(
    () =>
      repository.recordInvoice({
        provider: "stripe",
        providerInvoiceId: "in_3",
        status: "paid",
      }),
    /insert failed/,
  );
  assert.ok(pool.calls.some((call) => /^rollback$/i.test(call.sql)));
});

test("recordInvoice requires a transactional pool and an invoice id", async () => {
  const repository = createAccountsRepository({ getPool: () => makePool() });
  await assert.rejects(
    () => repository.recordInvoice({ provider: "stripe", providerInvoiceId: "in_4" }),
    /pool\.connect/,
  );
  await assert.rejects(
    () => repository.recordInvoice({ provider: "stripe" }),
    /provider and providerInvoiceId/,
  );
});

test("listInvoices filters by fiscal year and keeps sequence order", async () => {
  const pool = makePool([
    { rows: [{ invoice_number: "DAHKA-2026-0001", sequence: 1 }], rowCount: 1 },
  ]);
  const repository = createAccountsRepository({ getPool: () => pool });

  const rows = await repository.listInvoices({ fiscalYear: 2026 });

  assert.equal(rows.length, 1);
  assert.equal(rows[0].invoice_number, "DAHKA-2026-0001");
  const query = pool.calls[0];
  assert.match(query.sql, /order by fiscal_year, sequence/);
  assert.deepEqual(query.params, [2026]);
});

test("listInvoices reads every year when no year is given", async () => {
  const pool = makePool([{ rows: [], rowCount: 0 }]);
  const repository = createAccountsRepository({ getPool: () => pool });

  await repository.listInvoices();

  assert.deepEqual(pool.calls[0].params, [null]);
});

test("recordRefund upserts on the charge and reports creation", async () => {
  const pool = makePool([{ rowCount: 1, rows: [{ id: "refund_1", created: true }] }]);
  const repository = createAccountsRepository({ getPool: () => pool });

  const outcome = await repository.recordRefund({
    provider: "stripe",
    providerChargeId: "ch_1",
    amount: 5000,
    amountRefunded: 2500,
    currency: "eur",
  });

  assert.equal(outcome.created, true);
  assert.equal(outcome.refund.id, "refund_1");
  const { sql, params } = pool.calls[0];
  assert.match(sql, /on conflict \(provider, provider_charge_id\) do update/);
  assert.match(sql, /greatest/);
  assert.deepEqual(params, [
    "stripe",
    "ch_1",
    null,
    null,
    5000,
    2500,
    "eur",
    false,
    null,
  ]);
});

test("recordRefund rejects a missing charge id", async () => {
  const repository = createAccountsRepository({ getPool: () => makePool() });
  await assert.rejects(
    repository.recordRefund({ provider: "stripe", amount: 100 }),
    TypeError,
  );
});

test("updateSubscriptionStatus refuses an older event", async () => {
  const pool = makePool([{ rows: [], rowCount: 0 }]);
  const repository = createAccountsRepository({ getPool: () => pool });

  const result = await repository.updateSubscriptionStatus({
    provider: "stripe",
    providerSubscriptionId: "sub_1",
    status: "active",
    lastEventAt: "2026-12-01T00:00:00.000Z",
  });

  assert.equal(result, null);
  assert.match(pool.calls[0].sql, /\$5 >= last_event_at/);
  assert.deepEqual(pool.calls[0].params, [
    "stripe",
    "sub_1",
    "active",
    null,
    "2026-12-01T00:00:00.000Z",
  ]);
});

test("listSubscriptionsDueForDunning filters past_due with a cooldown", async () => {
  const pool = makePool([{ rows: [{ provider: "stripe" }], rowCount: 1 }]);
  const repository = createAccountsRepository({ getPool: () => pool });

  const rows = await repository.listSubscriptionsDueForDunning({
    cooldownHours: 48,
    limit: 10,
  });

  assert.deepEqual(rows, [{ provider: "stripe" }]);
  assert.match(pool.calls[0].sql, /status = 'past_due'/);
  assert.match(pool.calls[0].sql, /make_interval\(hours => \$1\)/);
  assert.deepEqual(pool.calls[0].params, [48, 10]);
});

test("markDunningSent stamps the cooldown", async () => {
  const pool = makePool([{ rows: [{ id: "sub_row" }], rowCount: 1 }]);
  const repository = createAccountsRepository({ getPool: () => pool });

  const result = await repository.markDunningSent({
    provider: "stripe",
    providerSubscriptionId: "sub_1",
  });

  assert.deepEqual(result, { id: "sub_row" });
  assert.match(pool.calls[0].sql, /last_dunning_at = now\(\)/);
  assert.deepEqual(pool.calls[0].params, ["stripe", "sub_1"]);
});
