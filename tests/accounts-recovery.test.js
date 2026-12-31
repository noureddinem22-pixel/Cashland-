import test from "node:test";
import assert from "node:assert/strict";

import {
  buildRecoveryEmail,
  buildRecoveryLink,
  createRecoveryToken,
  hashRecoveryToken,
  isValidRecoveryToken,
  normalizeRecoveryLocale,
  RECOVERY_COOLDOWN_MINUTES,
  RECOVERY_TOKEN_TTL_MINUTES,
  recoveryCooldownStart,
  recoveryExpiry,
} from "../lib/accounts/recovery.js";
import { createRecoveryRequestHandler } from "../app/api/billing/recover/route.js";
import { createRecoveryVerifyHandler } from "../app/api/billing/recover/verify/route.js";

const baseEnv = {
  ACCOUNTS_ENABLED: "true",
  DATABASE_URL: "postgres://u:p@example.test/db",
  EMAILS_ENABLED: "true",
  EMAIL_WEBHOOK_URL: "https://mail.example.test/hook",
  EMAIL_FROM: "DAHKA <no-reply@example.test>",
  SITE_URL: "https://dahka.example.test",
};

const SAME_ORIGIN = {
  origin: "https://dahka.example.test",
  host: "dahka.example.test",
};

function postRequest(body, headers = SAME_ORIGIN) {
  return new Request("https://dahka.example.test/api/billing/recover", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

function verifyRequest(token) {
  return new Request(
    `https://dahka.example.test/api/billing/recover/verify?token=${encodeURIComponent(token)}`,
  );
}

function fakeRepo({
  customers = [],
  recent = false,
  consumed = null,
  access = null,
} = {}) {
  const calls = { created: [], consumed: [] };
  return {
    calls,
    async findCustomersByEmail() {
      return customers;
    },
    async hasRecentRecoveryToken() {
      return recent;
    },
    async createRecoveryToken(args) {
      calls.created.push(args);
      return "token_row";
    },
    async consumeRecoveryToken(args) {
      calls.consumed.push(args);
      return consumed;
    },
    async getAccessByCustomerId() {
      return access;
    },
  };
}

test("tokens are 32 random bytes in base64url and hash deterministically", () => {
  const first = createRecoveryToken();
  const second = createRecoveryToken();
  assert.notEqual(first.token, second.token);
  assert.equal(first.token.length, 43);
  assert.ok(isValidRecoveryToken(first.token));
  assert.match(first.tokenHash, /^[0-9a-f]{64}$/);
  assert.equal(first.tokenHash, hashRecoveryToken(first.token));
  assert.notEqual(first.tokenHash, first.token);
});

test("malformed tokens are rejected before any database work", () => {
  for (const bad of ["", "short", "a".repeat(42), "a".repeat(44), "with space", null]) {
    assert.equal(isValidRecoveryToken(bad), false, String(bad));
  }
});

test("links point at the verify endpoint and encode the token", () => {
  const link = buildRecoveryLink({
    siteUrl: "https://dahka.example.test/",
    token: "abc-DEF_123",
  });
  assert.equal(
    link,
    "https://dahka.example.test/api/billing/recover/verify?token=abc-DEF_123",
  );
});

test("expiry and cooldown use the declared windows", () => {
  const now = Date.parse("2026-12-31T12:00:00Z");
  assert.equal(
    recoveryExpiry(now).toISOString(),
    new Date(now + RECOVERY_TOKEN_TTL_MINUTES * 60_000).toISOString(),
  );
  assert.equal(
    recoveryCooldownStart(now).toISOString(),
    new Date(now - RECOVERY_COOLDOWN_MINUTES * 60_000).toISOString(),
  );
});

test("the e-mail states the single use and the manual-licence limit", () => {
  const fr = buildRecoveryEmail({ locale: "fr", link: "https://x.test/l" });
  assert.match(fr.subject, /récupération/i);
  assert.match(fr.text, /une seule fois/);
  assert.match(fr.text, /manuellement/);

  const en = buildRecoveryEmail({ locale: "en-GB", link: "https://x.test/l" });
  assert.match(en.subject, /recovery/i);
  assert.match(en.text, /only once/);
  assert.equal(normalizeRecoveryLocale("en-US"), "en");
  assert.equal(normalizeRecoveryLocale("fr-FR"), "fr");
  assert.equal(normalizeRecoveryLocale(undefined), "fr");
});

test("a cross-origin request is refused", async () => {
  const POST = createRecoveryRequestHandler({ env: baseEnv, repository: fakeRepo() });
  const response = await POST(
    postRequest(
      { email: "buyer@example.test" },
      { ...SAME_ORIGIN, origin: "https://evil.test" },
    ),
  );
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "CROSS_ORIGIN_FORBIDDEN");
});

test("an invalid address is rejected", async () => {
  const POST = createRecoveryRequestHandler({ env: baseEnv, repository: fakeRepo() });
  const response = await POST(postRequest({ email: "not-an-email" }));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "INVALID_EMAIL");
});

test("without e-mail or database the route fails closed", async () => {
  const POST = createRecoveryRequestHandler({
    env: { ...baseEnv, EMAILS_ENABLED: "false" },
    repository: fakeRepo(),
  });
  const response = await POST(postRequest({ email: "buyer@example.test" }));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "RECOVERY_NOT_CONFIGURED");
});

test("an unknown address answers exactly like a known one", async () => {
  const delivered = [];
  const deliver = async (args) => {
    delivered.push(args);
    return { status: "sent" };
  };
  const POST = createRecoveryRequestHandler({
    env: baseEnv,
    repository: fakeRepo({ customers: [] }),
    deliver,
  });
  const response = await POST(postRequest({ email: "unknown@example.test" }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "accepted" });
  assert.equal(delivered.length, 0);
});

test("a known address receives one link and only the hash is stored", async () => {
  const delivered = [];
  const repo = fakeRepo({
    customers: [{ id: "cust_1", email: "buyer@example.test", provider: "stripe" }],
  });
  const POST = createRecoveryRequestHandler({
    env: baseEnv,
    repository: repo,
    deliver: async (args) => {
      delivered.push(args);
      return { status: "sent" };
    },
  });

  const response = await POST(postRequest({ email: "Buyer@Example.test" }));
  assert.equal(response.status, 200);
  assert.equal(delivered.length, 1);

  const payload = delivered[0].payload;
  assert.equal(payload.to, "buyer@example.test");
  assert.equal(payload.template, "access_recovery");
  assert.equal(payload.metadata.customerId, "cust_1");
  assert.doesNotMatch(JSON.stringify(payload.metadata), /token=/);

  const link = payload.text.match(/https:\/\/\S+token=\S+/)[0];
  const token = decodeURIComponent(link.split("token=")[1]);
  assert.ok(isValidRecoveryToken(token));

  assert.equal(repo.calls.created.length, 1);
  assert.equal(repo.calls.created[0].tokenHash, hashRecoveryToken(token));
  assert.notEqual(repo.calls.created[0].tokenHash, token);
});

test("a second request inside the cooldown sends nothing", async () => {
  const delivered = [];
  const POST = createRecoveryRequestHandler({
    env: baseEnv,
    repository: fakeRepo({
      customers: [{ id: "cust_1", email: "buyer@example.test" }],
      recent: true,
    }),
    deliver: async (args) => {
      delivered.push(args);
      return { status: "sent" };
    },
  });
  const response = await POST(postRequest({ email: "buyer@example.test" }));
  assert.equal(response.status, 200);
  assert.equal(delivered.length, 0);
});

test("a store failure is reported without leaking account existence", async () => {
  const POST = createRecoveryRequestHandler({
    env: baseEnv,
    repository: {
      async findCustomersByEmail() {
        throw new Error("boom");
      },
    },
  });
  const response = await POST(postRequest({ email: "buyer@example.test" }));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "RECOVERY_UNAVAILABLE");
});

test("the verify route refuses a malformed token without touching the store", async () => {
  const repo = fakeRepo();
  const GET = createRecoveryVerifyHandler({ env: baseEnv, repository: repo });
  const response = await GET(verifyRequest("short"));
  assert.equal(response.status, 303);
  assert.match(response.headers.get("location"), /recovery=invalid$/);
  assert.equal(repo.calls.consumed.length, 0);
});

test("the verify route fails closed when accounts are disabled", async () => {
  const GET = createRecoveryVerifyHandler({
    env: { ...baseEnv, ACCOUNTS_ENABLED: "false" },
    repository: fakeRepo(),
  });
  const response = await GET(verifyRequest(createRecoveryToken().token));
  assert.match(response.headers.get("location"), /recovery=unavailable$/);
});

test("a token already used or expired is rejected", async () => {
  const GET = createRecoveryVerifyHandler({
    env: baseEnv,
    repository: fakeRepo({ consumed: null }),
  });
  const response = await GET(verifyRequest(createRecoveryToken().token));
  assert.match(response.headers.get("location"), /recovery=invalid$/);
});

test("a consumed token whose customer vanished is rejected", async () => {
  const GET = createRecoveryVerifyHandler({
    env: baseEnv,
    repository: fakeRepo({ consumed: "cust_1", access: null }),
  });
  const response = await GET(verifyRequest(createRecoveryToken().token));
  assert.match(response.headers.get("location"), /recovery=invalid$/);
});

test("without a ready provider the buyer is sent to the manual path", async () => {
  const GET = createRecoveryVerifyHandler({
    env: baseEnv,
    repository: fakeRepo({
      consumed: "cust_1",
      access: { customer: {}, subscriptions: [] },
    }),
  });
  const response = await GET(verifyRequest(createRecoveryToken().token));
  assert.match(response.headers.get("location"), /recovery=manual$/);
});
