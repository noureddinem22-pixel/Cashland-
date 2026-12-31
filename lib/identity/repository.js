// PostgreSQL access for DAHKA OS identity. Every statement is explicit and
// parameterised; the pool is injected so tests exercise the real SQL with a
// fake pool, the same contract as lib/accounts/repository.js.
//
// Security rules encoded here:
// * the database stores token and API-key digests, never the bearer material;
// * a session is valid only while `expires_at > now()` and `revoked_at is null`;
// * a user belongs to exactly one account in this model, created with it.

export const ROLE_OWNER = "owner";
export const ROLE_MEMBER = "member";

export function createIdentityRepository({ getPool } = {}) {
  if (typeof getPool !== "function") {
    throw new TypeError("getPool must be a function");
  }

  const query = (sql, params) => getPool().query(sql, params);

  async function addMember({ accountId, userId, role = ROLE_MEMBER }) {
    const result = await query(
      `insert into dahka_identity.members (account_id, user_id, role)
       values ($1, $2, $3)
       on conflict (account_id, user_id) do nothing
       returning account_id, user_id, role`,
      [accountId, userId, role],
    );
    return result.rows[0] ?? null;
  }

  return {
    async createUserWithAccount({ email, passwordHash, displayName = "" }) {
      const result = await query(
        `with new_account as (
           insert into dahka_identity.accounts (name, plan)
           values ($3, 'free')
           returning id, plan
         ), new_user as (
           insert into dahka_identity.users (email, password_hash, display_name)
           values ($1, $2, $4)
           on conflict (email) do nothing
           returning id, email, display_name, created_at
         ), membership as (
           insert into dahka_identity.members (account_id, user_id, role)
           select a.id, u.id, 'owner' from new_account a, new_user u
           returning account_id, user_id
         )
         select u.id as user_id, u.email, u.display_name, u.created_at,
                m.account_id, a.plan, 'owner'::text as role
         from new_user u, membership m, new_account a`,
        [email, passwordHash, displayName.slice(0, 80), displayName],
      );
      return result.rows[0] ?? null;
    },

    async findUserByEmail(email) {
      const result = await query(
        `select u.id as user_id, u.email, u.password_hash, u.display_name, u.status,
                m.account_id, m.role, a.plan
         from dahka_identity.users u
         join dahka_identity.members m on m.user_id = u.id
         join dahka_identity.accounts a on a.id = m.account_id
         where u.email = $1
         limit 1`,
        [email],
      );
      return result.rows[0] ?? null;
    },

    async findUserById(userId) {
      const result = await query(
        `select u.id as user_id, u.email, u.display_name, u.status,
                m.account_id, m.role, a.plan
         from dahka_identity.users u
         join dahka_identity.members m on m.user_id = u.id
         join dahka_identity.accounts a on a.id = m.account_id
         where u.id = $1
         limit 1`,
        [userId],
      );
      return result.rows[0] ?? null;
    },

    async touchLastLogin(userId) {
      await query(
        `update dahka_identity.users set last_login_at = now(), updated_at = now() where id = $1`,
        [userId],
      );
    },

    async updateAccountPlan(accountId, plan) {
      await query(
        `update dahka_identity.accounts set plan = $2, updated_at = now() where id = $1`,
        [accountId, plan],
      );
    },

    async updatePasswordHash(userId, passwordHash) {
      await query(
        `update dahka_identity.users set password_hash = $2, updated_at = now() where id = $1`,
        [userId, passwordHash],
      );
    },

    async createSession({ userId, tokenHash, expiresAt, userAgent = "" }) {
      const result = await query(
        `insert into dahka_identity.sessions (user_id, token_hash, expires_at, user_agent)
         values ($1, $2, $3, $4)
         on conflict (token_hash) do nothing
         returning id, user_id, expires_at, created_at`,
        [userId, tokenHash, expiresAt, String(userAgent).slice(0, 200)],
      );
      return result.rows[0] ?? null;
    },

    async findSessionUser(tokenHash) {
      const result = await query(
        `select s.id as session_id, s.expires_at, u.id as user_id, u.email,
                u.display_name, u.status, m.account_id, m.role, a.plan
         from dahka_identity.sessions s
         join dahka_identity.users u on u.id = s.user_id
         join dahka_identity.members m on m.user_id = u.id
         join dahka_identity.accounts a on a.id = m.account_id
         where s.token_hash = $1
           and s.revoked_at is null
           and s.expires_at > now()
         limit 1`,
        [tokenHash],
      );
      return result.rows[0] ?? null;
    },

    async revokeSession(tokenHash) {
      const result = await query(
        `update dahka_identity.sessions
         set revoked_at = now()
         where token_hash = $1 and revoked_at is null`,
        [tokenHash],
      );
      return result.rowCount === 1;
    },

    async revokeAllSessions(userId) {
      const result = await query(
        `update dahka_identity.sessions
         set revoked_at = now()
         where user_id = $1 and revoked_at is null`,
        [userId],
      );
      return result.rowCount;
    },

    async countAccountMembers(accountId) {
      const result = await query(
        `select count(*)::int as members from dahka_identity.members where account_id = $1`,
        [accountId],
      );
      return result.rows[0]?.members ?? 0;
    },

    addMember,

    async listMembers(accountId) {
      const result = await query(
        `select u.id as user_id, u.email, u.display_name, m.role, m.created_at
         from dahka_identity.members m
         join dahka_identity.users u on u.id = m.user_id
         where m.account_id = $1
         order by m.created_at asc`,
        [accountId],
      );
      return result.rows;
    },

    async countPendingInvitations(accountId) {
      const result = await query(
        `select count(*)::int as pending
         from dahka_identity.invitations
         where account_id = $1 and accepted_at is null and expires_at > now()`,
        [accountId],
      );
      return result.rows[0]?.pending ?? 0;
    },

    async createInvitation({ accountId, email, role, tokenHash, expiresAt, invitedBy }) {
      const result = await query(
        `insert into dahka_identity.invitations
           (account_id, email, role, token_hash, expires_at, invited_by)
         values ($1, $2, $3, $4, $5, $6)
         returning id, email, role, expires_at, created_at`,
        [accountId, email, role, tokenHash, expiresAt, invitedBy],
      );
      return result.rows[0] ?? null;
    },

    async findInvitationByHash(tokenHash) {
      const result = await query(
        `select i.id, i.account_id, i.email, i.role, i.expires_at, i.accepted_at, a.plan
         from dahka_identity.invitations i
         join dahka_identity.accounts a on a.id = i.account_id
         where i.token_hash = $1
         limit 1`,
        [tokenHash],
      );
      return result.rows[0] ?? null;
    },

    async acceptInvitation({ id, accountId, userId, role }) {
      const claimed = await query(
        `update dahka_identity.invitations
         set accepted_at = now()
         where id = $1 and accepted_at is null and expires_at > now()
         returning id`,
        [id],
      );
      if (claimed.rowCount !== 1) return null;
      return addMember({ accountId, userId, role });
    },

    async listApiKeys(accountId) {
      const result = await query(
        `select id, name, prefix, last4, last_used_at, revoked_at, created_at
         from dahka_identity.api_keys
         where account_id = $1
         order by created_at desc`,
        [accountId],
      );
      return result.rows;
    },

    async countActiveApiKeys(accountId) {
      const result = await query(
        `select count(*)::int as keys
         from dahka_identity.api_keys
         where account_id = $1 and revoked_at is null`,
        [accountId],
      );
      return result.rows[0]?.keys ?? 0;
    },

    async createApiKey({ accountId, createdBy, name, prefix, keyHash, last4 }) {
      const result = await query(
        `insert into dahka_identity.api_keys
           (account_id, created_by, name, prefix, key_hash, last4)
         values ($1, $2, $3, $4, $5, $6)
         on conflict (prefix) do nothing
         returning id, name, prefix, last4, created_at`,
        [accountId, createdBy, name, prefix, keyHash, last4],
      );
      return result.rows[0] ?? null;
    },

    async revokeApiKey({ accountId, id }) {
      const result = await query(
        `update dahka_identity.api_keys
         set revoked_at = now()
         where id = $1 and account_id = $2 and revoked_at is null
         returning id`,
        [id, accountId],
      );
      return result.rowCount === 1;
    },

    async findApiKeyByPrefix(prefix) {
      const result = await query(
        `select k.id, k.account_id, k.key_hash, a.plan
         from dahka_identity.api_keys k
         join dahka_identity.accounts a on a.id = k.account_id
         where k.prefix = $1 and k.revoked_at is null
         limit 1`,
        [prefix],
      );
      return result.rows[0] ?? null;
    },

    async touchApiKey(id) {
      await query(`update dahka_identity.api_keys set last_used_at = now() where id = $1`, [id]);
    },
  };
}
