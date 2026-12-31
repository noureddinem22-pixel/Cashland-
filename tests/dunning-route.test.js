import test from "node:test";
import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { createDunningHandler } from "../app/api/cron/dunning/route.js";

const SECRET = "cron-secret-for-tests-0123456789";

const baseEnv = {
  CRON_SECRET: SECRET,
  ACCOUNTS_ENABLED: "true",
  DATABASE_URL: "postgres://u:p@example.test/db",
  EMAILS_ENABLED: "true",
  EMAIL_WEBHOOK_URL: "https://mail.example.test/hook",
  EMAIL_FROM: "DAHKA <no-reply@example.test>",
  BILLING_SITE_URL: "https://dahka.example.test",
};

function request(token) {
  return new Request("http://localhost/api/cron/dunning", {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

function repo(rows = []) {
  const calls = { marked: [] };
  return {
    calls,
    async listSubscriptionsDueForDunning() {
      return rows;
    },
    async markDunningSent(args) {
      calls.marked.push(args);
      return { id: "sub_row" };
    },
  };
}

test("refuses to run without a configured CRON_SECRET", async () => {
  const GET = createDunningHandler({ env: {}, repository: repo() });
  const response = await GET(request(SECRET));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "CRON_NOT_CONFIGURED");
});

test("rejects a wrong bearer token", async () => {
  const GET = createDunningHandler({ env: baseEnv, repository: repo() });
  const response = await GET(request("wrong-token-wrong-token"));
  assert.equal(response.status, 401);
});

test("fails closed when the ledger is disabled", async () => {
  const env = { ...baseEnv, ACCOUNTS_ENABLED: "false" };
  const GET = createDunningHandler({ env, repository: repo() });
  const response = await GET(request(SECRET));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "ACCOUNTS_DISABLED");
});

test("fails closed when e-mail delivery is not configured", async () => {
  const env = { ...baseEnv, EMAILS_ENABLED: "false" };
  const GET = createDunningHandler({ env, repository: repo() });
  const response = await GET(request(SECRET));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "EMAILS_DISABLED");
});

test("sends one reminder per candidate and records the cooldown", async () => {
  const rows = [
    { provider: "stripe", provider_subscription_id: "sub_1", email: "a@example.test" },
    { provider: "stripe", provider_subscription_id: "sub_2", email: "b@example.test" },
  ];
  const repository = repo(rows);
  const sent = [];
  const GET = createDunningHandler({
    env: baseEnv,
    repository,
    send: async ({ payload, config }) => {
      sent.push({ payload, config });
      return { status: "sent" };
    },
  });

  const response = await GET(request(SECRET));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.candidates, 2);
  assert.equal(body.sent, 2);
  assert.equal(body.failed, 0);

  assert.equal(sent.length, 2);
  assert.equal(sent[0].payload.to, "a@example.test");
  assert.equal(sent[0].payload.template, "payment_failed");
  assert.match(sent[0].payload.text, /pricing/);
  assert.deepEqual(
    repository.calls.marked.map((call) => call.providerSubscriptionId),
    ["sub_1", "sub_2"],
  );
});

test("does not record the cooldown when delivery fails", async () => {
  const repository = repo([
    { provider: "stripe", provider_subscription_id: "sub_1", email: "a@example.test" },
  ]);
  const GET = createDunningHandler({
    env: baseEnv,
    repository,
    send: async () => ({ status: "failed", reason: "delivery_failed" }),
  });

  const response = await GET(request(SECRET));
  const body = await response.json();
  assert.equal(body.failed, 1);
  assert.equal(body.sent, 0);
  assert.equal(repository.calls.marked.length, 0);
});

test("returns a stable code when the store is unavailable", async () => {
  const GET = createDunningHandler({
    env: baseEnv,
    repository: {
      async listSubscriptionsDueForDunning() {
        throw new Error("db down");
      },
    },
  });
  const response = await GET(request(SECRET));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "DUNNING_STORE_UNAVAILABLE");
});

// --- QStash transport -------------------------------------------------------

const QSTASH_KEY = "qstash_signing_key_for_tests_0123456789";
const QSTASH_ENV = {
  ...baseEnv,
  CRON_SECRET: "",
  QSTASH_CURRENT_SIGNING_KEY: QSTASH_KEY,
};
const DESTINATION = "http://localhost/api/cron/dunning";

function qstashRequest({ key = QSTASH_KEY, sub = DESTINATION, exp, body = "" } = {}) {
  const b64 = (value) => Buffer.from(value).toString("base64url");
  const iat = Math.floor(Date.now() / 1000);
  const head = `${b64(JSON.stringify({ alg: "HS256", typ: "JWT" }))}.${b64(
    JSON.stringify({
      iss: "Upstash",
      sub,
      nbf: iat - 5,
      exp: exp ?? iat + 300,
      iat,
      jti: "jwt_route_test",
      body: createHash("sha256").update(body).digest("base64url"),
    }),
  )}`;
  const signature = createHmac("sha256", key).update(head).digest("base64url");
  return new Request(DESTINATION, {
    headers: { "upstash-signature": `${head}.${signature}` },
  });
}

test("a signed QStash delivery replaces the CRON_SECRET bearer", async () => {
  const GET = createDunningHandler({
    env: { ...QSTASH_ENV, ACCOUNTS_ENABLED: "" },
    repository: repo(),
  });
  const response = await GET(qstashRequest());
  // Auth passed: the next gate (accounts disabled) is what answers.
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "ACCOUNTS_DISABLED");
});

test("a forged QStash signature is refused, even beside a valid bearer", async () => {
  const GET = createDunningHandler({
    env: { ...baseEnv, QSTASH_CURRENT_SIGNING_KEY: QSTASH_KEY },
    repository: repo(),
  });
  const forged = qstashRequest({ key: "not_our_key" });
  forged.headers.set("authorization", `Bearer ${SECRET}`);
  const response = await GET(forged);
  assert.equal(response.status, 401);
  assert.equal((await response.json()).code, "QSTASH_BAD_SIGNATURE");
});

test("an unsigned header is ignored when QStash is not configured", async () => {
  const GET = createDunningHandler({ env: baseEnv, repository: repo() });
  const request = new Request(DESTINATION, {
    headers: { "upstash-signature": "forged", authorization: `Bearer ${SECRET}` },
  });
  const response = await GET(request);
  // No signing key is configured, so the header cannot grant anything; the
  // bearer still authorises the call.
  assert.notEqual(response.status, 401);
});
