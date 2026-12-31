// In-memory identity repository: same contract as lib/identity/repository.js.
// It lets the service logic be tested without a database, without mocking the
// service itself.
import { randomUUID } from "node:crypto";

export function createMemoryIdentityRepository({ plan = "free" } = {}) {
  const users = new Map();
  const accounts = new Map();
  const members = [];
  const sessions = new Map();
  const apiKeys = new Map();
  const invitations = new Map();
  const calls = [];

  function userRow(user) {
    const membership = members.find((entry) => entry.user_id === user.id);
    return {
      user_id: user.id,
      email: user.email,
      password_hash: user.password_hash,
      display_name: user.display_name,
      status: user.status,
      account_id: membership.account_id,
      role: membership.role,
      plan: accounts.get(membership.account_id).plan,
    };
  }

  return {
    calls,
    users,
    accounts,
    members,
    sessions,
    apiKeys,
    invitations,

    setPlan(planId) {
      for (const account of accounts.values()) account.plan = planId;
    },
    expireSession(tokenHash) {
      const session = sessions.get(tokenHash);
      if (session) session.expires_at = new Date(Date.now() - 1000);
    },
    addUser({ email, passwordHash = "x", role = "owner", status = "active", accountId }) {
      const account = accountId ?? randomUUID();
      if (!accounts.has(account)) accounts.set(account, { id: account, plan });
      const id = randomUUID();
      users.set(id, { id, email, password_hash: passwordHash, display_name: "", status });
      members.push({ account_id: account, user_id: id, role, created_at: new Date() });
      return { id, accountId: account };
    },

    async createUserWithAccount({ email, passwordHash, displayName }) {
      calls.push("createUserWithAccount");
      if ([...users.values()].some((user) => user.email === email)) return null;
      const accountId = randomUUID();
      accounts.set(accountId, { id: accountId, plan });
      const id = randomUUID();
      users.set(id, { id, email, password_hash: passwordHash, display_name: displayName, status: "active" });
      members.push({ account_id: accountId, user_id: id, role: "owner", created_at: new Date() });
      return userRow(users.get(id));
    },

    async findUserByEmail(email) {
      calls.push("findUserByEmail");
      const user = [...users.values()].find((entry) => entry.email === email);
      return user ? userRow(user) : null;
    },

    async findUserById(id) {
      return users.has(id) ? userRow(users.get(id)) : null;
    },

    async touchLastLogin(id) {
      calls.push("touchLastLogin");
      const user = users.get(id);
      if (user) user.last_login_at = new Date();
    },

    async updateAccountPlan(accountId, planId) {
      calls.push("updateAccountPlan");
      const account = accounts.get(accountId);
      if (account) account.plan = planId;
    },

    async updatePasswordHash(id, hash) {
      calls.push("updatePasswordHash");
      const user = users.get(id);
      if (user) user.password_hash = hash;
    },

    async createSession({ userId, tokenHash, expiresAt, userAgent }) {
      sessions.set(tokenHash, { id: randomUUID(), user_id: userId, token_hash: tokenHash, expires_at: expiresAt, revoked_at: null, user_agent: userAgent });
      return { id: randomUUID(), user_id: userId, expires_at: expiresAt };
    },

    async findSessionUser(tokenHash) {
      calls.push("findSessionUser");
      const session = sessions.get(tokenHash);
      if (!session || session.revoked_at) return null;
      if (new Date(session.expires_at).getTime() <= Date.now()) return null;
      const user = users.get(session.user_id);
      if (!user) return null;
      return { session_id: session.id, ...userRow(user) };
    },

    async revokeSession(tokenHash) {
      const session = sessions.get(tokenHash);
      if (!session || session.revoked_at) return false;
      session.revoked_at = new Date();
      return true;
    },

    async revokeAllSessions(userId) {
      let count = 0;
      for (const session of sessions.values()) {
        if (session.user_id === userId && !session.revoked_at) {
          session.revoked_at = new Date();
          count += 1;
        }
      }
      return count;
    },

    async countAccountMembers(accountId) {
      return members.filter((entry) => entry.account_id === accountId).length;
    },

    async addMember({ accountId, userId, role }) {
      if (members.some((entry) => entry.account_id === accountId && entry.user_id === userId)) return null;
      members.push({ account_id: accountId, user_id: userId, role, created_at: new Date() });
      return { account_id: accountId, user_id: userId, role };
    },

    async listMembers(accountId) {
      return members
        .filter((entry) => entry.account_id === accountId)
        .map((entry) => {
          const user = users.get(entry.user_id);
          return { user_id: entry.user_id, email: user.email, display_name: user.display_name, role: entry.role, created_at: entry.created_at };
        });
    },

    async countPendingInvitations(accountId) {
      return [...invitations.values()].filter(
        (entry) =>
          entry.account_id === accountId &&
          !entry.accepted_at &&
          new Date(entry.expires_at).getTime() > Date.now(),
      ).length;
    },

    async createInvitation({ accountId, email, role, tokenHash, expiresAt, invitedBy }) {
      const id = randomUUID();
      invitations.set(tokenHash, { id, account_id: accountId, email, role, expires_at: expiresAt, accepted_at: null, invited_by: invitedBy });
      return { id, email, role, expires_at: expiresAt, created_at: new Date() };
    },

    async findInvitationByHash(tokenHash) {
      const invitation = invitations.get(tokenHash);
      if (!invitation) return null;
      return { ...invitation, plan: accounts.get(invitation.account_id)?.plan ?? "free" };
    },

    async acceptInvitation({ id, accountId, userId, role }) {
      const invitation = [...invitations.values()].find((entry) => entry.id === id);
      if (!invitation || invitation.accepted_at) return null;
      if (new Date(invitation.expires_at).getTime() <= Date.now()) return null;
      invitation.accepted_at = new Date();
      return this.addMember({ accountId, userId, role });
    },

    async listApiKeys(accountId) {
      return [...apiKeys.values()].filter((entry) => entry.account_id === accountId);
    },

    async countActiveApiKeys(accountId) {
      return [...apiKeys.values()].filter((entry) => entry.account_id === accountId && !entry.revoked_at).length;
    },

    async createApiKey({ accountId, createdBy, name, prefix, keyHash, last4 }) {
      const id = randomUUID();
      apiKeys.set(prefix, { id, account_id: accountId, created_by: createdBy, name, prefix, key_hash: keyHash, last4, last_used_at: null, revoked_at: null, created_at: new Date() });
      return { id, name, prefix, last4, created_at: new Date() };
    },

    async revokeApiKey({ accountId, id }) {
      const entry = [...apiKeys.values()].find((key) => key.id === id && key.account_id === accountId);
      if (!entry || entry.revoked_at) return false;
      entry.revoked_at = new Date();
      return true;
    },

    async findApiKeyByPrefix(prefix) {
      const entry = apiKeys.get(prefix);
      if (!entry || entry.revoked_at) return null;
      return { id: entry.id, account_id: entry.account_id, key_hash: entry.key_hash, plan: accounts.get(entry.account_id).plan };
    },

    async touchApiKey(id) {
      const entry = [...apiKeys.values()].find((key) => key.id === id);
      if (entry) entry.last_used_at = new Date();
    },
  };
}
