// Minimal SQL router for the identity statements. It is not a database: it
// returns the rows PostgreSQL would return for the exact statements
// lib/identity/repository.js issues, so the HTTP layer can be exercised end to
// end without a server. The real SQL is proven separately by
// tests/integration/identity-migration.test.js against PostgreSQL.
import { randomUUID } from "node:crypto";

export function createIdentityFakePool({ plan = "free" } = {}) {
  const users = [];
  const sessions = [];
  const apiKeys = [];
  const statements = [];
  const state = { fail: false };

  function rows(result) {
    return { rows: result ?? [], rowCount: (result ?? []).length };
  }

  function matches(sql, pattern) {
    return pattern.test(sql.replace(/\s+/g, " ").trim());
  }

  return {
    users,
    sessions,
    apiKeys,
    statements,
    state,
    async query(sql, params = []) {
      statements.push({ sql, params });
      if (state.fail) throw new Error("connection terminated unexpectedly");

      if (matches(sql, /^with new_account as/)) {
        const [email, passwordHash, , displayName] = params;
        if (users.some((user) => user.email === email)) return rows([]);
        const user = {
          user_id: randomUUID(),
          email,
          password_hash: passwordHash,
          display_name: displayName,
          status: "active",
          account_id: randomUUID(),
          role: "owner",
          plan,
          created_at: new Date(),
        };
        users.push(user);
        return rows([user]);
      }

      if (matches(sql, /select u\.id as user_id, u\.email, u\.password_hash/)) {
        const user = users.find((entry) => entry.email === params[0]);
        return rows(user ? [user] : []);
      }

      if (matches(sql, /insert into dahka_identity\.sessions/)) {
        const [userId, tokenHash, expiresAt, userAgent] = params;
        const session = { id: randomUUID(), user_id: userId, token_hash: tokenHash, expires_at: expiresAt, revoked_at: null, user_agent: userAgent };
        sessions.push(session);
        return rows([session]);
      }

      if (matches(sql, /select s\.id as session_id/)) {
        const session = sessions.find(
          (entry) => entry.token_hash === params[0] && !entry.revoked_at && new Date(entry.expires_at) > new Date(),
        );
        if (!session) return rows([]);
        const user = users.find((entry) => entry.user_id === session.user_id);
        return rows([{ session_id: session.id, ...user }]);
      }

      if (matches(sql, /update dahka_identity\.sessions set revoked_at = now\(\) where token_hash/)) {
        const session = sessions.find((entry) => entry.token_hash === params[0] && !entry.revoked_at);
        if (!session) return { rows: [], rowCount: 0 };
        session.revoked_at = new Date();
        return { rows: [{ id: session.id }], rowCount: 1 };
      }

      if (matches(sql, /update dahka_identity\.users set last_login_at/)) return { rows: [], rowCount: 1 };
      if (matches(sql, /update dahka_identity\.users set password_hash/)) return { rows: [], rowCount: 1 };

      if (matches(sql, /select count\(\*\)::int as keys/)) {
        const count = apiKeys.filter((entry) => entry.account_id === params[0] && !entry.revoked_at).length;
        return rows([{ keys: count }]);
      }

      if (matches(sql, /insert into dahka_identity\.api_keys/)) {
        const [accountId, createdBy, name, prefix, keyHash, last4] = params;
        const entry = { id: randomUUID(), account_id: accountId, created_by: createdBy, name, prefix, key_hash: keyHash, last4, last_used_at: null, revoked_at: null, created_at: new Date() };
        apiKeys.push(entry);
        return rows([entry]);
      }

      if (matches(sql, /select id, name, prefix, last4, last_used_at, revoked_at, created_at/)) {
        return rows(apiKeys.filter((entry) => entry.account_id === params[0]));
      }

      if (matches(sql, /update dahka_identity\.api_keys set revoked_at = now\(\) where id = \$1 and account_id/)) {
        const entry = apiKeys.find((key) => key.id === params[0] && key.account_id === params[1] && !key.revoked_at);
        if (!entry) return { rows: [], rowCount: 0 };
        entry.revoked_at = new Date();
        return { rows: [{ id: entry.id }], rowCount: 1 };
      }

      if (matches(sql, /select k\.id, k\.account_id, k\.key_hash/)) {
        const entry = apiKeys.find((key) => key.prefix === params[0] && !key.revoked_at);
        return rows(entry ? [{ id: entry.id, account_id: entry.account_id, key_hash: entry.key_hash, plan }] : []);
      }

      if (matches(sql, /update dahka_identity\.api_keys set last_used_at/)) return { rows: [], rowCount: 1 };
      if (matches(sql, /select count\(\*\)::int as members/)) return rows([{ members: 1 }]);
      if (matches(sql, /select count\(\*\)::int as pending/)) return rows([{ pending: 0 }]);

      throw new Error(`unhandled identity statement: ${sql.replace(/\s+/g, " ").slice(0, 120)}`);
    },
  };
}
