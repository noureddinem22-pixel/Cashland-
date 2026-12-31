import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import pg from "pg";

import { createAccountsRepository } from "../../lib/accounts/repository.js";
import { createRecoveryToken } from "../../lib/accounts/recovery.js";

const { Client } = pg;

const CONFIG = (() => {
  if (process.env.DATABASE_URL) {
    return { connectionString: process.env.DATABASE_URL };
  }
  if (!process.env.PGHOST) return null;
  return {
    host: process.env.PGHOST,
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER || "postgres",
    password: process.env.PGPASSWORD || "",
    database: process.env.PGDATABASE || "dahka_test",
  };
})();

test(
  "recovery tokens are single use, expire, and cannot be replayed",
  { skip: !CONFIG ? "DATABASE_URL or PG* variables are not set" : false },
  async (t) => {
    const client = new Client(CONFIG);
    await client.connect();
    const createdCustomers = [];
    t.after(async () => {
      for (const id of createdCustomers) {
        await client.query("delete from dahka_billing.customers where id = $1", [id]);
      }
      await client.end();
    });

    for (const file of ["0002_billing_accounts.sql", "0008_access_recovery.sql"]) {
      const sql = await readFile(
        new URL(`../../db/migrations/${file}`, import.meta.url),
        "utf8",
      );
      await client.query(sql);
    }

    const repository = createAccountsRepository({ getPool: () => client });
    const email = `recovery-${Date.now()}@example.test`;
    const { rows: customers } = await client.query(
      `insert into dahka_billing.customers (email, provider, provider_customer_id)
       values ($1, 'stripe', $2)
       returning id`,
      [email, `cus_${Date.now()}`],
    );
    const customerId = customers[0].id;
    createdCustomers.push(customerId);

    // RLS is enabled so the table is service-only, like the rest of the schema.
    const { rows: rls } = await client.query(
      `select relrowsecurity from pg_class
        where oid = 'dahka_billing.recovery_tokens'::regclass`,
    );
    assert.equal(rls[0].relrowsecurity, true);

    const first = createRecoveryToken();
    await repository.createRecoveryToken({
      customerId,
      tokenHash: first.tokenHash,
      expiresAt: new Date(Date.now() + 60_000),
    });

    const consumed = await repository.consumeRecoveryToken({
      tokenHash: first.tokenHash,
    });
    assert.equal(consumed, customerId);

    const replay = await repository.consumeRecoveryToken({
      tokenHash: first.tokenHash,
    });
    assert.equal(replay, null, "a token must not be usable twice");

    const expired = createRecoveryToken();
    await repository.createRecoveryToken({
      customerId,
      tokenHash: expired.tokenHash,
      expiresAt: new Date(Date.now() - 1_000),
    });
    assert.equal(
      await repository.consumeRecoveryToken({ tokenHash: expired.tokenHash }),
      null,
      "an expired token must not be accepted",
    );

    const stale = createRecoveryToken();
    await repository.createRecoveryToken({
      customerId,
      tokenHash: stale.tokenHash,
      expiresAt: new Date(Date.now() + 60_000),
    });
    const fresh = createRecoveryToken();
    await repository.createRecoveryToken({
      customerId,
      tokenHash: fresh.tokenHash,
      expiresAt: new Date(Date.now() + 60_000),
    });
    assert.equal(
      await repository.consumeRecoveryToken({ tokenHash: stale.tokenHash }),
      null,
      "a new request must invalidate the previous unused link",
    );
    assert.equal(
      await repository.consumeRecoveryToken({ tokenHash: fresh.tokenHash }),
      customerId,
    );

    assert.equal(
      await repository.hasRecentRecoveryToken({
        customerId,
        since: new Date(Date.now() - 60_000),
      }),
      true,
    );
    assert.equal(
      await repository.hasRecentRecoveryToken({
        customerId,
        since: new Date(Date.now() + 60_000),
      }),
      false,
    );

    const access = await repository.getAccessByCustomerId({ customerId });
    assert.equal(access.customer.email, email);
    assert.deepEqual(access.subscriptions, []);
  },
);

test(
  "recovery tokens are removed with their customer",
  { skip: !CONFIG ? "DATABASE_URL or PG* variables are not set" : false },
  async (t) => {
    const client = new Client(CONFIG);
    await client.connect();
    t.after(async () => {
      await client.end();
    });

    for (const file of ["0002_billing_accounts.sql", "0008_access_recovery.sql"]) {
      const sql = await readFile(
        new URL(`../../db/migrations/${file}`, import.meta.url),
        "utf8",
      );
      await client.query(sql);
    }

    const repository = createAccountsRepository({ getPool: () => client });
    const { rows } = await client.query(
      `insert into dahka_billing.customers (email, provider, provider_customer_id)
       values ($1, 'polar', $2)
       returning id`,
      [`cascade-${Date.now()}@example.test`, `polar_${Date.now()}`],
    );
    const customerId = rows[0].id;

    const { tokenHash } = createRecoveryToken();
    await repository.createRecoveryToken({
      customerId,
      tokenHash,
      expiresAt: new Date(Date.now() + 60_000),
    });

    await client.query("delete from dahka_billing.customers where id = $1", [customerId]);
    const { rowCount } = await client.query(
      "select 1 from dahka_billing.recovery_tokens where customer_id = $1",
      [customerId],
    );
    assert.equal(rowCount, 0);
  },
);
