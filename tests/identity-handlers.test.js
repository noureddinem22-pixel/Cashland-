import test from "node:test";
import assert from "node:assert/strict";
import { afterEach } from "node:test";
import { createAccountHandlers } from "../lib/identity/handlers.js";
import { resetAuthRateLimitState } from "../lib/identity/rate-limit.js";
import { SESSION_COOKIE } from "../lib/identity/session-cookie.js";
import { createIdentityFakePool } from "./helpers/identity-fake-pool.js";

const PASSWORD = "un-mot-de-passe-solide-2026";
const ENV = Object.freeze({ DATABASE_URL: "configured-database-url-for-test" });
const OPEN_RATE_LIMIT = Object.freeze({ configured: false, windowSeconds: 300, limit: 1000 });

function setup({ env = ENV, rateLimitConfig = OPEN_RATE_LIMIT } = {}) {
  const pool = createIdentityFakePool();
  const handlers = createAccountHandlers({
    getPool: () => pool,
    env,
    rateLimitConfig,
    now: () => new Date("2026-12-31T12:00:00.000Z"),
  });
  return { pool, handlers };
}

function jsonRequest(path, body, { origin, headers = {} } = {}) {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(origin ? { origin } : {}),
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function getRequest(path, { cookie } = {}) {
  return new Request(`http://localhost${path}`, {
    headers: cookie ? { cookie } : {},
  });
}

function cookieValue(response, name = SESSION_COOKIE) {
  const header = response.headers.get("set-cookie") || "";
  const match = header.split(";")[0];
  return match.startsWith(`${name}=`) ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

async function registered(handlers) {
  const response = await handlers.register(
    jsonRequest("/api/account/register", { email: "nour@example.com", password: PASSWORD, displayName: "Nour" }),
  );
  assert.equal(response.status, 201, await response.clone().text());
  return { response, token: cookieValue(response) };
}

afterEach(() => {
  resetAuthRateLimitState();
});

test("register answers 201, sets a hardened cookie and never returns the hash", async () => {
  const { handlers, pool } = setup();
  const { response, token } = await registered(handlers);
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);

  const setCookie = response.headers.get("set-cookie");
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Lax/);
  assert.match(setCookie, /Path=\//);
  assert.match(setCookie, /Max-Age=\d+/);

  const payload = await response.json();
  assert.equal(payload.user.email, "nour@example.com");
  assert.equal(payload.user.role, "owner");
  assert.equal(payload.user.seats, 1);
  const serialized = JSON.stringify(payload);
  assert.equal(serialized.includes("scrypt$"), false);
  assert.equal(serialized.includes(PASSWORD), false);
  assert.equal(serialized.includes(token), false);

  // The stored digest is not the token.
  assert.equal(pool.sessions.length, 1);
  assert.notEqual(pool.sessions[0].token_hash, token);
});

test("every identity answer is no-store", async () => {
  const { handlers } = setup();
  const response = await handlers.register(
    jsonRequest("/api/account/register", { email: "nour@example.com", password: PASSWORD }),
  );
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("a duplicate e-mail is a 409 with a stable code", async () => {
  const { handlers } = setup();
  await registered(handlers);
  const response = await handlers.register(
    jsonRequest("/api/account/register", { email: "nour@example.com", password: PASSWORD }),
  );
  assert.equal(response.status, 409);
  const payload = await response.json();
  assert.equal(payload.code, "EMAIL_TAKEN");
  assert.match(payload.error, /existe déjà/);
});

test("a short password is refused with its own code", async () => {
  const { handlers } = setup();
  const response = await handlers.register(
    jsonRequest("/api/account/register", { email: "nour@example.com", password: "court" }),
  );
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "PASSWORD_TOO_SHORT");
});

test("login succeeds with the right password and fails identically otherwise", async () => {
  const { handlers } = setup();
  await registered(handlers);

  const ok = await handlers.login(
    jsonRequest("/api/account/login", { email: "nour@example.com", password: PASSWORD }),
  );
  assert.equal(ok.status, 200);
  assert.match(cookieValue(ok), /^[A-Za-z0-9_-]{43}$/);

  const wrong = await handlers.login(
    jsonRequest("/api/account/login", { email: "nour@example.com", password: "mauvais-mot-de-passe" }),
  );
  const unknown = await handlers.login(
    jsonRequest("/api/account/login", { email: "inconnu@example.com", password: PASSWORD }),
  );
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.deepEqual(await wrong.json(), await unknown.json());
});

test("the session endpoint answers the user, or a refusal, and never a stack", async () => {
  const { handlers } = setup();
  const { token } = await registered(handlers);

  const anonymous = await handlers.session(getRequest("/api/account/session"));
  assert.equal(anonymous.status, 401);
  assert.equal((await anonymous.json()).code, "SESSION_REQUIRED");

  const authenticated = await handlers.session(
    getRequest("/api/account/session", { cookie: `${SESSION_COOKIE}=${token}` }),
  );
  assert.equal(authenticated.status, 200);
  assert.equal((await authenticated.json()).user.email, "nour@example.com");

  const forged = await handlers.session(
    getRequest("/api/account/session", { cookie: `${SESSION_COOKIE}=${"a".repeat(43)}` }),
  );
  assert.equal(forged.status, 401);
  assert.equal((await forged.json()).code, "SESSION_INVALID");
});

test("a malformed session cookie is refused without a 500", async () => {
  const { handlers } = setup();
  const response = await handlers.session(
    getRequest("/api/account/session", { cookie: `${SESSION_COOKIE}=%E0%A4%A` }),
  );
  assert.equal(response.status, 401);
});

test("logout clears the cookie even without a session", async () => {
  const { handlers } = setup();
  const response = await handlers.logout(jsonRequest("/api/account/logout", {}));
  assert.equal(response.status, 200);
  assert.match(response.headers.get("set-cookie"), /Max-Age=0/);
});

test("a cross-origin register is refused before any database work", async () => {
  const { handlers, pool } = setup();
  const response = await handlers.register(
    jsonRequest("/api/account/register", { email: "nour@example.com", password: PASSWORD }, {
      origin: "https://evil.example",
      headers: { host: "dahka.test" },
    }),
  );
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "CROSS_ORIGIN_FORBIDDEN");
  assert.equal(pool.statements.length, 0);
});

test("without a database the endpoints fail closed", async () => {
  const { handlers } = setup({ env: {} });
  const response = await handlers.register(
    jsonRequest("/api/account/register", { email: "nour@example.com", password: PASSWORD }),
  );
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "ACCOUNTS_UNAVAILABLE");
});

test("an oversized or malformed body is refused with a stable code", async () => {
  const { handlers } = setup();
  const big = await handlers.register(
    jsonRequest("/api/account/register", { email: "nour@example.com", password: "x".repeat(9000) }),
  );
  assert.equal(big.status, 413);
  assert.equal((await big.json()).code, "REQUEST_TOO_LARGE");

  const malformed = await handlers.register(jsonRequest("/api/account/register", "{not json"));
  assert.equal(malformed.status, 400);
  assert.equal((await malformed.json()).code, "INVALID_JSON");
});

test("a database outage is a 503, never a leaked driver message", async () => {
  const { handlers, pool } = setup();
  pool.state.fail = true;
  const response = await handlers.register(
    jsonRequest("/api/account/register", { email: "nour@example.com", password: PASSWORD }),
  );
  assert.equal(response.status, 503);
  const payload = await response.json();
  assert.equal(payload.code, "ACCOUNT_STORE_ERROR");
  assert.equal(JSON.stringify(payload).includes("connection terminated"), false);
});

test("API keys: created once, listed without the secret, revoked once", async () => {
  const { handlers } = setup();
  const { token } = await registered(handlers);
  const cookie = `${SESSION_COOKIE}=${token}`;

  const anonymous = await handlers.listApiKeys(getRequest("/api/account/api-keys"));
  assert.equal(anonymous.status, 401);

  const created = await handlers.createApiKey(
    jsonRequest("/api/account/api-keys", { name: "Production" }, { headers: { cookie } }),
  );
  assert.equal(created.status, 201);
  const payload = await created.json();
  assert.match(payload.key, /^dk_live_/);
  assert.equal(payload.apiKey.name, "Production");

  const list = await handlers.listApiKeys(getRequest("/api/account/api-keys", { cookie }));
  assert.equal(list.status, 200);
  const listed = await list.json();
  assert.equal(listed.keys.length, 1);
  assert.equal(JSON.stringify(listed).includes(payload.key), false);

  const revoked = await handlers.revokeApiKey(
    getRequest("/api/account/api-keys", { cookie }),
    { id: payload.apiKey.id },
  );
  assert.equal(revoked.status, 200);
  const again = await handlers.revokeApiKey(
    getRequest("/api/account/api-keys", { cookie }),
    { id: payload.apiKey.id },
  );
  assert.equal(again.status, 404);
  assert.equal((await again.json()).code, "API_KEY_NOT_FOUND");
});

test("the rate limiter closes the login door after the configured attempts", async () => {
  const { handlers } = setup({
    rateLimitConfig: { configured: false, windowSeconds: 300, limit: 2 },
  });
  const attempt = () =>
    handlers.login(jsonRequest("/api/account/login", { email: "nour@example.com", password: PASSWORD }, {
      headers: { "x-forwarded-for": "203.0.113.7" },
    }));

  assert.equal((await attempt()).status, 401);
  assert.equal((await attempt()).status, 401);
  const limited = await attempt();
  assert.equal(limited.status, 429);
  assert.equal((await limited.json()).code, "RATE_LIMITED");
  assert.match(limited.headers.get("retry-after"), /^\d+$/);
});

test("invitations and members require a session", async () => {
  const { handlers } = setup();
  assert.equal((await handlers.listMembers(getRequest("/api/account/members"))).status, 401);
  assert.equal(
    (await handlers.invite(jsonRequest("/api/account/invitations", { email: "a@example.com" }))).status,
    401,
  );
  assert.equal(
    (await handlers.acceptInvitation(jsonRequest("/api/account/invitations/accept", { token: "x" }))).status,
    401,
  );
});
