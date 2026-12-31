import test from "node:test";
import assert from "node:assert/strict";
import { createIdentityService, publicUser } from "../lib/identity/service.js";
import { MAX_API_KEYS_PER_ACCOUNT } from "../lib/identity/policy.js";
import { hashToken } from "../lib/identity/tokens.js";
import { createMemoryIdentityRepository } from "./helpers/identity-memory-repository.js";

const PASSWORD = "un-mot-de-passe-solide-2026";

function setup(options = {}) {
  const repository = createMemoryIdentityRepository(options);
  return { repository, service: createIdentityService({ repository }) };
}

async function registered(options = {}) {
  const context = setup(options);
  const result = await context.service.register({
    email: "nour@example.com",
    password: PASSWORD,
    displayName: "Nour",
  });
  assert.equal(result.ok, true, JSON.stringify(result));
  return { ...context, result, token: result.session.token };
}

test("register creates the account, the owner member and a session", async () => {
  const { repository, result, token } = await registered();
  assert.equal(result.status, 201);
  assert.equal(result.user.email, "nour@example.com");
  assert.equal(result.user.role, "owner");
  assert.equal(result.user.plan, "free");
  assert.equal(result.user.seats, 1);
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  // The raw token is never stored, only its digest.
  assert.equal(repository.sessions.has(token), false);
  assert.equal(repository.sessions.has(hashToken(token)), true);
  // The password is hashed with scrypt, never stored as given.
  const stored = [...repository.users.values()][0].password_hash;
  assert.ok(stored.startsWith("scrypt$"));
  assert.equal(stored.includes(PASSWORD), false);
});

test("register normalises the e-mail and refuses a duplicate", async () => {
  const { service } = await registered();
  const again = await service.register({ email: "  NOUR@Example.com ", password: PASSWORD });
  assert.equal(again.ok, false);
  assert.equal(again.code, "EMAIL_TAKEN");
  assert.equal(again.status, 409);
});

test("register refuses a short password and an invalid e-mail before any write", async () => {
  const { service, repository } = setup();
  const short = await service.register({ email: "a@example.com", password: "court" });
  assert.equal(short.code, "PASSWORD_TOO_SHORT");
  const bad = await service.register({ email: "nope", password: PASSWORD });
  assert.equal(bad.code, "EMAIL_INVALID");
  assert.equal(repository.calls.includes("createUserWithAccount"), false);
});

test("login returns a session and refuses a wrong password", async () => {
  const { service } = await registered();
  const ok = await service.login({ email: "nour@example.com", password: PASSWORD });
  assert.equal(ok.ok, true);
  assert.notEqual(ok.session.token, undefined);

  const wrong = await service.login({ email: "nour@example.com", password: "mauvais-mot-de-passe" });
  assert.equal(wrong.ok, false);
  assert.equal(wrong.code, "INVALID_CREDENTIALS");
  assert.equal(wrong.status, 401);
});

test("an unknown e-mail answers exactly like a wrong password", async () => {
  const { service } = await registered();
  const unknown = await service.login({ email: "inconnu@example.com", password: PASSWORD });
  const wrong = await service.login({ email: "nour@example.com", password: "mauvais-mot-de-passe" });
  assert.deepEqual(
    { code: unknown.code, status: unknown.status },
    { code: wrong.code, status: wrong.status },
  );
});

test("a disabled account cannot log in", async () => {
  const { service, repository } = await registered();
  const user = [...repository.users.values()][0];
  user.status = "disabled";
  const result = await service.login({ email: user.email, password: PASSWORD });
  assert.equal(result.code, "ACCOUNT_DISABLED");
  assert.equal(result.status, 403);
});

test("an old hash is upgraded at the next successful login", async () => {
  const { scrypt } = await import("node:crypto");
  const { promisify } = await import("node:util");
  const { verifyPassword, PASSWORD_HASH_PREFIX } = await import("../lib/identity/password.js");
  const { repository, service } = setup();

  // A valid hash produced with the previous parameters (N=4096).
  const salt = Buffer.from("0123456789abcdef");
  const derived = await promisify(scrypt)(PASSWORD.normalize("NFKC"), salt, 64, {
    N: 4096,
    r: 8,
    p: 1,
    maxmem: 128 * 4096 * 8 * 2,
  });
  const legacy = `scrypt$4096$8$1$${salt.toString("base64")}$${derived.toString("base64")}`;
  repository.addUser({ email: "ancien@example.com", passwordHash: legacy });

  const ok = await service.login({ email: "ancien@example.com", password: PASSWORD });
  assert.equal(ok.ok, true, JSON.stringify(ok));
  assert.equal(repository.calls.includes("updatePasswordHash"), true);
  const stored = [...repository.users.values()][0].password_hash;
  assert.ok(stored.startsWith(PASSWORD_HASH_PREFIX), stored);
  assert.equal(await verifyPassword(PASSWORD, stored), true);
});

test("the session gives back the current user, and logout kills it", async () => {
  const { service, token } = await registered();
  const current = await service.currentUser({ token });
  assert.equal(current.ok, true);
  assert.equal(current.user.email, "nour@example.com");

  const out = await service.logout({ token });
  assert.equal(out.revoked, true);
  const after = await service.currentUser({ token });
  assert.equal(after.code, "SESSION_INVALID");
  assert.equal(after.status, 401);
});

test("an expired or unknown session is refused", async () => {
  const { service, repository, token } = await registered();
  repository.expireSession(hashToken(token));
  assert.equal((await service.currentUser({ token })).code, "SESSION_INVALID");
  assert.equal((await service.currentUser({ token: "inconnu" })).code, "SESSION_INVALID");
  assert.equal((await service.currentUser({})).code, "SESSION_REQUIRED");
});

test("an API key is shown once, listed by prefix, and revocable", async () => {
  const { service, token } = await registered();
  const created = await service.createApiKey({ token, name: "Production" });
  assert.equal(created.ok, true);
  assert.equal(created.status, 201);
  assert.match(created.key, /^dk_live_/);
  assert.equal(created.apiKey.name, "Production");
  assert.equal(JSON.stringify(created.apiKey).includes(created.key), false);

  const list = await service.listApiKeys({ token });
  assert.equal(list.keys.length, 1);
  assert.equal(JSON.stringify(list.keys).includes(created.key), false);

  const auth = await service.authenticateApiKey({ key: created.key });
  assert.equal(auth.ok, true);
  assert.equal(auth.account.plan, "free");

  const revoked = await service.revokeApiKey({ token, id: created.apiKey.id });
  assert.equal(revoked.ok, true);
  assert.equal((await service.authenticateApiKey({ key: created.key })).code, "API_KEY_INVALID");
  assert.equal((await service.revokeApiKey({ token, id: created.apiKey.id })).code, "API_KEY_NOT_FOUND");
});

test("an API key is capped per account and a foreign key is refused", async () => {
  const { service, token } = await registered();
  for (let index = 0; index < MAX_API_KEYS_PER_ACCOUNT; index += 1) {
    assert.equal((await service.createApiKey({ token })).ok, true);
  }
  const overflow = await service.createApiKey({ token });
  assert.equal(overflow.code, "API_KEY_LIMIT_REACHED");
  assert.equal(overflow.status, 429);

  const other = await registered();
  const forgery = await service.authenticateApiKey({ key: "dk_live_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" });
  assert.equal(forgery.code, "API_KEY_INVALID");
  assert.equal((await other.service.authenticateApiKey({ key: undefined })).code, "API_KEY_INVALID");
});

test("API key endpoints require a session", async () => {
  const { service } = await registered();
  assert.equal((await service.createApiKey({})).code, "SESSION_REQUIRED");
  assert.equal((await service.listApiKeys({ token: "inconnu" })).code, "SESSION_INVALID");
  assert.equal((await service.revokeApiKey({ token: "inconnu", id: "x" })).code, "SESSION_INVALID");
});

test("the owner invites one seat, and a second invitation exceeds a free plan", async () => {
  const { service, token, repository } = await registered();
  const refused = await service.invite({ token, email: "collegue@example.com" });
  assert.equal(refused.code, "SEAT_LIMIT_REACHED");
  assert.equal(refused.status, 402);
  assert.equal(refused.seats, 1);

  // A business plan adds the seat this invitation needs.
  repository.setPlan("business");
  const allowed = await service.invite({ token, email: "collegue@example.com" });
  assert.equal(allowed.ok, true);
  assert.equal(allowed.status, 201);
  const first2 = allowed;
  assert.equal(repository.invitations.size, 1);
  assert.equal(first2.invitation.email, "collegue@example.com");
  assert.match(first2.inviteToken, /^[A-Za-z0-9_-]{43}$/);
  // Only the digest is stored.
  assert.equal(repository.invitations.has(first2.inviteToken), false);
  assert.equal(repository.invitations.has(hashToken(first2.inviteToken)), true);
});

test("a business plan opens additional seats", async () => {
  const { service, token, repository } = await registered({ plan: "business" });
  assert.equal((await service.invite({ token, email: "a@example.com" })).ok, true);
  assert.equal((await service.invite({ token, email: "b@example.com" })).ok, true);
  assert.equal((await service.listMembers({ token })).seats, 5);
  // Five members total: owner + four invitees.
  for (const email of ["c@example.com", "d@example.com"]) {
    assert.equal((await service.invite({ token, email })).ok, true);
  }
  assert.equal((await service.invite({ token, email: "e@example.com" })).code, "SEAT_LIMIT_REACHED");
  assert.equal(repository.members.length, 1);
});

test("only the owner can invite, and not themselves", async () => {
  const { service, token, repository } = await registered({ plan: "business" });
  const member = repository.addUser({ email: "membre@example.com", role: "member" });
  const { createSessionToken } = await import("../lib/identity/tokens.js");
  const minted = createSessionToken();
  await repository.createSession({ userId: member.id, tokenHash: minted.hash, expiresAt: new Date(Date.now() + 60_000) });

  assert.equal((await service.invite({ token: minted.token, email: "x@example.com" })).code, "OWNER_REQUIRED");
  assert.equal((await service.invite({ token, email: "NOUR@example.com" })).code, "INVITATION_SELF");
});

test("an invitation is accepted once, by the right e-mail, before it expires", async () => {
  const { service, token, repository } = await registered({ plan: "business" });
  const invite = await service.invite({ token, email: "collegue@example.com" });
  // A different account in the same store tries the link: it must not open.
  const intruder = await service.register({ email: "intrus@example.com", password: PASSWORD });
  assert.equal(
    (await service.acceptInvitation({ token: intruder.session.token, inviteToken: invite.inviteToken })).code,
    "INVITATION_EMAIL_MISMATCH",
  );

  const invited = await service.register({ email: "collegue@example.com", password: PASSWORD });
  const accepted = await service.acceptInvitation({
    token: invited.session.token,
    inviteToken: invite.inviteToken,
  });
  assert.equal(accepted.ok, true);
  assert.equal(accepted.account.role, "member");

  // Replaying the same invitation is refused.
  assert.equal(
    (await service.acceptInvitation({ token: invited.session.token, inviteToken: invite.inviteToken })).code,
    "INVITATION_ALREADY_USED",
  );
  assert.equal((await service.acceptInvitation({ token: invited.session.token })).code, "INVITATION_TOKEN_REQUIRED");
  assert.equal(
    (await service.acceptInvitation({ token: invited.session.token, inviteToken: "inconnu" })).code,
    "INVITATION_NOT_FOUND",
  );
  assert.ok(repository.members.length >= 2);
});

test("an expired invitation is refused with its own code", async () => {
  const { service, token, repository } = await registered({ plan: "business" });
  const invite = await service.invite({ token, email: "tard@example.com" });
  for (const invitation of repository.invitations.values()) {
    invitation.expires_at = new Date(Date.now() - 1000);
  }
  const invited = await service.register({ email: "tard@example.com", password: PASSWORD });
  const result = await service.acceptInvitation({
    token: invited.session.token,
    inviteToken: invite.inviteToken,
  });
  assert.equal(result.code, "INVITATION_EXPIRED");
  assert.equal(result.status, 410);
});

test("the public projection never exposes the password hash", async () => {
  const { result } = await registered();
  const projection = publicUser({ ...result.user, password_hash: "secret" });
  assert.equal(JSON.stringify(projection).includes("secret"), false);
  assert.deepEqual(Object.keys(projection).sort(), [
    "accountId",
    "email",
    "id",
    "name",
    "plan",
    "role",
    "seats",
  ]);
});
