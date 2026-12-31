import test from "node:test";
import assert from "node:assert/strict";
import { createIdentityService } from "../lib/identity/service.js";
import { createMemoryIdentityRepository } from "./helpers/identity-memory-repository.js";
import { linkPlanToAccount } from "../lib/identity/plan-link.js";
import { SESSION_COOKIE } from "../lib/identity/session-cookie.js";

async function signedInAccount({ plan = "free" } = {}) {
  const repository = createMemoryIdentityRepository({ plan });
  const service = createIdentityService({ repository });
  const registered = await service.register({
    email: "acheteur@example.com",
    password: "motdepasse-solide-2026",
    displayName: "Acheteur",
  });
  assert.equal(registered.ok, true);
  return { repository, service, token: registered.session.token, user: registered.user };
}

test("a lower plan never overwrites a higher one", async () => {
  const { repository, service, token } = await signedInAccount({ plan: "enterprise" });
  const result = await service.syncPlanFromEntitlement({ token, plan: "pro" });
  assert.equal(result.ok, true);
  assert.equal(result.plan, "enterprise");
  assert.equal(result.changed, false);
  assert.equal(repository.calls.includes("updateAccountPlan"), false);
});

test("a verified plan is mirrored onto the account", async () => {
  const { repository, service, token } = await signedInAccount({ plan: "free" });
  const result = await service.syncPlanFromEntitlement({ token, plan: "business" });
  assert.equal(result.ok, true);
  assert.equal(result.changed, true);
  const session = await service.currentUser({ token });
  assert.equal(session.user.plan, "business");
  assert.equal(repository.calls.filter((c) => c === "updateAccountPlan").length, 1);
});

test("an unknown plan is refused instead of written to the database", async () => {
  const { repository, service, token } = await signedInAccount();
  const result = await service.syncPlanFromEntitlement({ token, plan: "platinum" });
  assert.equal(result.ok, false);
  assert.equal(result.code, "INVALID_PLAN");
  assert.equal(repository.calls.includes("updateAccountPlan"), false);
});

test("without a session the plan is not linked", async () => {
  const { service } = await signedInAccount();
  const result = await service.syncPlanFromEntitlement({ token: "", plan: "pro" });
  assert.equal(result.ok, false);
  assert.equal(result.code, "SESSION_REQUIRED");
});

function sessionRequest(token) {
  return new Request("https://dahka.example/api/billing/activate", {
    method: "POST",
    headers: { cookie: `${SESSION_COOKIE}=${token}` },
  });
}

test("the activation hook links the plan and never throws on a store outage", async () => {
  const { token } = await signedInAccount({ plan: "free" });
  const pool = {
    query: async (text) => {
      if (/sessions/i.test(text) && /select/i.test(text)) {
        throw new Error("connexion perdue");
      }
      return { rows: [] };
    },
  };
  const linked = await linkPlanToAccount({
    request: sessionRequest(token),
    plan: "pro",
    getPool: () => pool,
    env: { DATABASE_URL: "postgres://placeholder/db" },
    log: { warn: () => {} },
  });
  assert.equal(linked.ok, false);
  assert.equal(linked.skipped, "store_error");
});

test("without a database the hook skips instead of calling the store", async () => {
  const linked = await linkPlanToAccount({
    request: sessionRequest("jeton_de_remplacement_0123456789"),
    plan: "pro",
    getPool: () => {
      throw new Error("le pool ne doit pas être touché");
    },
    env: {},
  });
  assert.equal(linked.ok, false);
  assert.equal(linked.skipped, "no_store");
});

test("without a session cookie the hook does nothing", async () => {
  const linked = await linkPlanToAccount({
    request: new Request("https://dahka.example/api/billing/activate", { method: "POST" }),
    plan: "pro",
    getPool: () => ({}),
    env: { DATABASE_URL: "postgres://placeholder/db" },
  });
  assert.equal(linked.skipped, "no_session");
});
