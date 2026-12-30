import test from "node:test";
import assert from "node:assert/strict";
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
