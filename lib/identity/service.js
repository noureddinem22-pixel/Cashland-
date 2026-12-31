// Orchestration for DAHKA OS identity. Pure logic over an injected repository:
// every branch is exercised by tests without a database.
//
// Returns result objects instead of throwing, so a route maps them to a status
// and a stable `code` without guessing. Every failure path is explicit: no
// branch can silently grant a session or a seat.

import { PLAN_IDS } from "../billing/plans.js";
import { hashPassword, needsRehash, verifyPassword } from "./password.js";
import {
  createApiKey as mintApiKey,
  createSessionToken,
  hashToken,
  parseApiKey,
  apiKeyMatches,
} from "./tokens.js";
import {
  MAX_API_KEYS_PER_ACCOUNT,
  canAddSeat,
  invitationExpiry,
  normalizeEmail,
  sessionExpiry,
  seatsForPlan,
  validateApiKeyName,
  validateDisplayName,
  validateEmail,
  validatePassword,
} from "./policy.js";
import { ROLE_MEMBER } from "./repository.js";

const fail = (status, code, extra = {}) => ({ ok: false, status, code, ...extra });

let dummyHash;
async function unknownUserHash() {
  // Equalises the cost of a login for an unknown e-mail with a real one, so a
  // response time cannot be used to enumerate accounts.
  if (!dummyHash) dummyHash = hashPassword("dahka-unknown-account-placeholder");
  return dummyHash;
}

export function publicUser(row) {
  if (!row) return null;
  const plan = row.plan || "free";
  return {
    id: row.user_id,
    email: row.email,
    name: row.display_name || "",
    role: row.role || ROLE_MEMBER,
    accountId: row.account_id,
    plan,
    seats: seatsForPlan(plan),
  };
}

export function createIdentityService({ repository } = {}) {
  if (!repository || typeof repository.findUserByEmail !== "function") {
    throw new TypeError("repository is required");
  }

  async function issueSession(userId, { userAgent = "" } = {}) {
    const { token, hash } = createSessionToken();
    const expiresAt = sessionExpiry();
    const row = await repository.createSession({
      userId,
      tokenHash: hash,
      expiresAt,
      userAgent,
    });
    if (!row) return null;
    return { token, expiresAt: row.expires_at ?? expiresAt };
  }

  return {
    async register({ email, password, displayName, userAgent = "" } = {}) {
      const emailCheck = validateEmail(email);
      if (!emailCheck.ok) return fail(400, emailCheck.code);
      const passwordCheck = validatePassword(password, { email: emailCheck.email });
      if (!passwordCheck.ok) return fail(400, passwordCheck.code);
      const nameCheck = validateDisplayName(displayName);
      if (!nameCheck.ok) return fail(400, nameCheck.code);

      const passwordHash = await hashPassword(password);
      const created = await repository.createUserWithAccount({
        email: emailCheck.email,
        passwordHash,
        displayName: nameCheck.name,
      });
      // The unique index on users.email is the only authority on duplication.
      if (!created) return fail(409, "EMAIL_TAKEN");

      const session = await issueSession(created.user_id, { userAgent });
      return {
        ok: true,
        status: 201,
        user: publicUser(created),
        session,
      };
    },

    async login({ email, password, userAgent = "" } = {}) {
      const emailCheck = validateEmail(email);
      if (!emailCheck.ok) return fail(400, emailCheck.code);
      if (typeof password !== "string" || password.length === 0) {
        return fail(400, "PASSWORD_REQUIRED");
      }

      const user = await repository.findUserByEmail(emailCheck.email);
      if (!user) {
        await verifyPassword(password, await unknownUserHash());
        return fail(401, "INVALID_CREDENTIALS");
      }
      if (user.status && user.status !== "active") return fail(403, "ACCOUNT_DISABLED");

      const valid = await verifyPassword(password, user.password_hash);
      if (!valid) return fail(401, "INVALID_CREDENTIALS");

      // Parameters improve over time; a successful login is the only moment the
      // plaintext is available to re-hash with the current ones.
      if (needsRehash(user.password_hash)) {
        await repository.updatePasswordHash(user.user_id, await hashPassword(password));
      }
      await repository.touchLastLogin(user.user_id);

      const session = await issueSession(user.user_id, { userAgent });
      return { ok: true, status: 200, user: publicUser(user), session };
    },

    async logout({ token } = {}) {
      if (!token) return { ok: true, status: 200, revoked: false };
      const revoked = await repository.revokeSession(hashToken(token));
      return { ok: true, status: 200, revoked: Boolean(revoked) };
    },

    async currentUser({ token } = {}) {
      if (!token) return fail(401, "SESSION_REQUIRED");
      const row = await repository.findSessionUser(hashToken(token));
      if (!row) return fail(401, "SESSION_INVALID");
      if (row.status && row.status !== "active") return fail(403, "ACCOUNT_DISABLED");
      return { ok: true, status: 200, user: publicUser(row), sessionId: row.session_id };
    },

    async listApiKeys({ token } = {}) {
      const auth = await this.currentUser({ token });
      if (!auth.ok) return auth;
      const keys = await repository.listApiKeys(auth.user.accountId);
      return { ok: true, status: 200, keys: keys.map(publicApiKey) };
    },

    async createApiKey({ token, name } = {}) {
      const auth = await this.currentUser({ token });
      if (!auth.ok) return auth;
      const nameCheck = validateApiKeyName(name);
      if (!nameCheck.ok) return fail(400, nameCheck.code);
      const active = await repository.countActiveApiKeys(auth.user.accountId);
      if (active >= MAX_API_KEYS_PER_ACCOUNT) return fail(429, "API_KEY_LIMIT_REACHED");

      const minted = mintApiKey();
      const created = await repository.createApiKey({
        accountId: auth.user.accountId,
        createdBy: auth.user.id,
        name: nameCheck.name,
        prefix: minted.prefix,
        keyHash: minted.hash,
        last4: minted.last4,
      });
      // A prefix collision is astronomically unlikely; retrying on it would
      // hide a real bug, so it fails loudly instead.
      if (!created) return fail(500, "API_KEY_CREATION_FAILED");
      return {
        ok: true,
        status: 201,
        // The full key leaves the server exactly once.
        key: minted.key,
        apiKey: publicApiKey(created),
      };
    },

    async revokeApiKey({ token, id } = {}) {
      const auth = await this.currentUser({ token });
      if (!auth.ok) return auth;
      if (typeof id !== "string" || id.length === 0)
        return fail(400, "API_KEY_ID_REQUIRED");
      const revoked = await repository.revokeApiKey({
        accountId: auth.user.accountId,
        id,
      });
      if (!revoked) return fail(404, "API_KEY_NOT_FOUND");
      return { ok: true, status: 200, revoked: true };
    },

    // Server-to-server entry point. Returns the account a key belongs to, or a
    // stable refusal. Never creates anything.
    async authenticateApiKey({ key } = {}) {
      const parsed = parseApiKey(key);
      if (!parsed) return fail(401, "API_KEY_INVALID");
      const row = await repository.findApiKeyByPrefix(parsed.prefix);
      if (!row) return fail(401, "API_KEY_INVALID");
      if (!apiKeyMatches(key, row.key_hash)) return fail(401, "API_KEY_INVALID");
      await repository.touchApiKey(row.id);
      return {
        ok: true,
        status: 200,
        account: {
          id: row.account_id,
          plan: row.plan || "free",
          seats: seatsForPlan(row.plan),
          apiKeyId: row.id,
        },
      };
    },

    /**
     * Mirrors a verified billing plan onto the account so an API key issued from
     * this account carries the plan the customer actually pays for. A lower plan
     * never overwrites a higher one: activating Pro must not demote Enterprise.
     */
    async syncPlanFromEntitlement({ token, plan } = {}) {
      if (!PLAN_IDS.includes(plan)) return fail(400, "INVALID_PLAN");
      const auth = await this.currentUser({ token });
      if (!auth.ok) return auth;
      const current = auth.user.plan || "free";
      if (PLAN_IDS.indexOf(current) >= PLAN_IDS.indexOf(plan)) {
        return { ok: true, status: 200, plan: current, changed: false };
      }
      await repository.updateAccountPlan(auth.user.accountId, plan);
      return { ok: true, status: 200, plan, changed: true };
    },

    async listMembers({ token } = {}) {
      const auth = await this.currentUser({ token });
      if (!auth.ok) return auth;
      const members = await repository.listMembers(auth.user.accountId);
      return {
        ok: true,
        status: 200,
        seats: auth.user.seats,
        members: members.map((row) => ({
          id: row.user_id,
          email: row.email,
          name: row.display_name || "",
          role: row.role,
          joinedAt: row.created_at,
        })),
      };
    },

    async invite({ token, email } = {}) {
      const auth = await this.currentUser({ token });
      if (!auth.ok) return auth;
      if (auth.user.role !== "owner") return fail(403, "OWNER_REQUIRED");
      const emailCheck = validateEmail(email);
      if (!emailCheck.ok) return fail(400, emailCheck.code);
      if (normalizeEmail(emailCheck.email) === normalizeEmail(auth.user.email)) {
        return fail(400, "INVITATION_SELF");
      }

      // A pending invitation holds its seat until it expires: without this,
      // one free seat could be promised to an unlimited number of people.
      const members = await repository.countAccountMembers(auth.user.accountId);
      const pending = await repository.countPendingInvitations(auth.user.accountId);
      if (!canAddSeat({ planId: auth.user.plan, currentMembers: members + pending })) {
        return fail(402, "SEAT_LIMIT_REACHED", { seats: auth.user.seats });
      }

      const { token: inviteToken, hash } = createSessionToken();
      const created = await repository.createInvitation({
        accountId: auth.user.accountId,
        email: emailCheck.email,
        role: ROLE_MEMBER,
        tokenHash: hash,
        expiresAt: invitationExpiry(),
        invitedBy: auth.user.id,
      });
      return {
        ok: true,
        status: 201,
        invitation: {
          id: created.id,
          email: created.email,
          expiresAt: created.expires_at,
        },
        // No e-mail transport is configured today: the owner forwards the link.
        inviteToken,
      };
    },

    async acceptInvitation({ token, inviteToken } = {}) {
      const auth = await this.currentUser({ token });
      if (!auth.ok) return auth;
      if (typeof inviteToken !== "string" || inviteToken.length === 0) {
        return fail(400, "INVITATION_TOKEN_REQUIRED");
      }
      const invitation = await repository.findInvitationByHash(hashToken(inviteToken));
      if (!invitation) return fail(404, "INVITATION_NOT_FOUND");
      if (invitation.accepted_at) return fail(409, "INVITATION_ALREADY_USED");
      if (new Date(invitation.expires_at).getTime() <= Date.now()) {
        return fail(410, "INVITATION_EXPIRED");
      }
      if (normalizeEmail(invitation.email) !== normalizeEmail(auth.user.email)) {
        return fail(403, "INVITATION_EMAIL_MISMATCH");
      }

      // The seat budget is the invited account's, not the guest's own account.
      const members = await repository.countAccountMembers(invitation.account_id);
      if (!canAddSeat({ planId: invitation.plan, currentMembers: members })) {
        return fail(402, "SEAT_LIMIT_REACHED", { seats: seatsForPlan(invitation.plan) });
      }

      const membership = await repository.acceptInvitation({
        id: invitation.id,
        accountId: invitation.account_id,
        userId: auth.user.id,
        role: invitation.role || ROLE_MEMBER,
      });
      if (!membership) return fail(409, "INVITATION_ALREADY_USED");
      return {
        ok: true,
        status: 200,
        account: { id: invitation.account_id, role: membership.role },
      };
    },
  };
}

export function publicApiKey(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name || "",
    prefix: row.prefix,
    last4: row.last4 || "",
    createdAt: row.created_at ?? null,
    lastUsedAt: row.last_used_at ?? null,
    revokedAt: row.revoked_at ?? null,
  };
}
