import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import pg from "pg";

const { Client } = pg;

const CONFIG = (() => {
  if (process.env.DATABASE_URL) return { connectionString: process.env.DATABASE_URL };
  if (!process.env.PGHOST) return null;
  return {
    host: process.env.PGHOST,
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER || "postgres",
    password: process.env.PGPASSWORD || "",
    database: process.env.PGDATABASE || "dahka_test",
  };
})();

const PASSWORD = "un-mot-de-passe-solide-2026";

test(
  "the identity migration applies twice and the repository works on real PostgreSQL",
  { skip: !CONFIG ? "DATABASE_URL or PG* variables are not set" : false },
  async (t) => {
    const client = new Client(CONFIG);
    await client.connect();
    t.after(async () => {
      await client.end();
    });

    const sql = await readFile(
      new URL("../../db/migrations/0009_identity_accounts.sql", import.meta.url),
      "utf8",
    );

    // Idempotent: applying it twice must not fail.
    await client.query(sql);
    await client.query(sql);

    // Everything the feature needs lives in its own schema.
    const tables = await client.query(
      `select table_name from information_schema.tables
       where table_schema = 'dahka_identity' order by table_name`,
    );
    assert.deepEqual(
      tables.rows.map((row) => row.table_name),
      ["accounts", "api_keys", "invitations", "members", "sessions", "users"],
    );

    const rls = await client.query(
      `select c.relname, c.relrowsecurity from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'dahka_identity' and c.relkind = 'r'
       order by c.relname`,
    );
    assert.equal(rls.rows.length, 6);
    for (const row of rls.rows) assert.equal(row.relrowsecurity, true, row.relname);

    // Real round-trip through the repository and the service.
    const { createIdentityRepository } = await import("../../lib/identity/repository.js");
    const { createIdentityService } = await import("../../lib/identity/service.js");
    const pool = { query: (statement, params) => client.query(statement, params) };
    const repository = createIdentityRepository({ getPool: () => pool });
    const service = createIdentityService({ repository });

    const email = `identite-${Date.now()}-${Math.random().toString(16).slice(2, 8)}@example.com`;
    try {
      const registered = await service.register({
        email,
        password: PASSWORD,
        displayName: "Test",
      });
      assert.equal(registered.ok, true, JSON.stringify(registered));
      assert.equal(registered.user.role, "owner");

      // The password is hashed and never readable in the row.
      const row = await client.query(
        `select u.password_hash, u.email from dahka_identity.users u where u.email = $1`,
        [email],
      );
      assert.equal(row.rows.length, 1);
      assert.ok(row.rows[0].password_hash.startsWith("scrypt$"));
      assert.equal(row.rows[0].password_hash.includes(PASSWORD), false);

      // A duplicate is refused by the unique index, mapped to a stable code.
      const duplicate = await service.register({ email, password: PASSWORD });
      assert.equal(duplicate.code, "EMAIL_TAKEN");

      // Login, session, logout.
      const login = await service.login({ email, password: PASSWORD });
      assert.equal(login.ok, true, JSON.stringify(login));
      const session = await service.currentUser({ token: login.session.token });
      assert.equal(session.ok, true);
      assert.equal(session.user.email, email);
      await service.logout({ token: login.session.token });
      assert.equal(
        (await service.currentUser({ token: login.session.token })).code,
        "SESSION_INVALID",
      );

      // API keys: only the digest is in the table.
      const created = await service.createApiKey({
        token: registered.session.token,
        name: "CI",
      });
      assert.equal(created.ok, true);
      const keyRow = await client.query(
        `select key_hash, prefix from dahka_identity.api_keys where prefix = $1`,
        [created.apiKey.prefix],
      );
      assert.equal(keyRow.rows[0].key_hash.includes(created.key), false);
      const auth = await service.authenticateApiKey({ key: created.key });
      assert.equal(auth.ok, true);
      assert.equal(
        (
          await service.revokeApiKey({
            token: registered.session.token,
            id: created.apiKey.id,
          })
        ).ok,
        true,
      );
      assert.equal(
        (await service.authenticateApiKey({ key: created.key })).code,
        "API_KEY_INVALID",
      );

      // Seats: a free plan cannot invite, a business plan can.
      assert.equal(
        (await service.invite({ token: registered.session.token, email: `x-${email}` }))
          .code,
        "SEAT_LIMIT_REACHED",
      );
      // The upgrade goes through the real activation path, never a hand-written
      // UPDATE: this is what makes an API key carry the plan actually paid for.
      const upgraded = await service.syncPlanFromEntitlement({
        token: registered.session.token,
        plan: "business",
      });
      assert.equal(upgraded.ok, true, JSON.stringify(upgraded));
      assert.equal(upgraded.changed, true);
      assert.equal(upgraded.plan, "business");
      const stored = await client.query(
        `select plan from dahka_identity.accounts a
         join dahka_identity.members m on m.account_id = a.id
         join dahka_identity.users u on u.id = m.user_id
         where u.email = $1`,
        [email],
      );
      assert.equal(stored.rows[0].plan, "business");
      // A later Pro activation must not demote a Business account.
      const noDemotion = await service.syncPlanFromEntitlement({
        token: registered.session.token,
        plan: "pro",
      });
      assert.equal(noDemotion.ok, true, JSON.stringify(noDemotion));
      assert.equal(noDemotion.changed, false);
      assert.equal(noDemotion.plan, "business");
      const invite = await service.invite({
        token: registered.session.token,
        email: `collegue-${email}`,
      });
      assert.equal(invite.ok, true, JSON.stringify(invite));

      // An invitation is single use.
      const guest = await service.register({
        email: `collegue-${email}`,
        password: PASSWORD,
      });
      const accepted = await service.acceptInvitation({
        token: guest.session.token,
        inviteToken: invite.inviteToken,
      });
      assert.equal(accepted.ok, true, JSON.stringify(accepted));
      assert.equal(
        (
          await service.acceptInvitation({
            token: guest.session.token,
            inviteToken: invite.inviteToken,
          })
        ).code,
        "INVITATION_ALREADY_USED",
      );
    } finally {
      // Clean up in dependency order; the schema stays for other tests.
      await client.query(
        `delete from dahka_identity.accounts where id in (
           select account_id from dahka_identity.members m
           join dahka_identity.users u on u.id = m.user_id
           where u.email like $1
         )`,
        [`%${email.split("@")[0]}%`],
      );
      await client.query(`delete from dahka_identity.users where email like $1`, [
        `%${email.split("@")[0]}%`,
      ]);
    }
  },
);
