import test from "node:test";
import assert from "node:assert/strict";

import {
  buildAuditPipeline,
  auditExitCode,
  AUDIT_STAGES,
  STAGE_OWNERS,
  STAGE_STATUS,
} from "../lib/audit/pipeline.js";
import { PRICE_BOOK } from "../lib/billing/pricing.js";

const FIXED_NOW = "2026-12-31T00:00:00.000Z";
const PRICE_BOOK_SIZE = Object.keys(PRICE_BOOK.plans.pro.monthly).length;

const run = (gates = {}, env = {}, now = FIXED_NOW) => buildAuditPipeline({ gates, env, now });

test("the nine requested stages are present, ordered and titled", () => {
  const result = run();
  assert.deepEqual(
    result.stages.map((stage) => stage.id),
    [...AUDIT_STAGES],
  );
  assert.deepEqual(
    result.stages.map((stage) => stage.order),
    [1, 2, 3, 4, 5, 6, 7, 8, 9],
  );
  for (const stage of result.stages) {
    assert.ok(stage.title.length > 0, `${stage.id} has a title`);
  }
});

test("every stage carries a known owner and non-empty evidence and next action", () => {
  const result = run();
  for (const stage of result.stages) {
    assert.ok(STAGE_OWNERS.includes(stage.owner), `${stage.id} owner ${stage.owner}`);
    assert.equal(typeof stage.evidence, "string");
    assert.ok(stage.evidence.length > 0, `${stage.id} evidence`);
    assert.equal(typeof stage.nextAction, "string");
    assert.ok(stage.nextAction.length > 0, `${stage.id} next action`);
  }
});

test("the same inputs produce the same verdict (deterministic)", () => {
  const gates = { tests: true, lint: true, build: true, secrets: true };
  assert.deepEqual(run(gates), run(gates));
});

test("an unmeasured gate stays unknown, never a silent success", () => {
  const result = run();
  const p0 = result.stages.find((stage) => stage.id === "p0");
  assert.equal(p0.status, STAGE_STATUS.UNKNOWN);
  const tests = result.stages.find((stage) => stage.id === "tests");
  assert.equal(tests.status, STAGE_STATUS.UNKNOWN);
});

test("a code defect fails the pipeline even without strict mode", () => {
  const result = run({ tests: false, lint: true, build: true });
  assert.equal(result.verdict, "broken");
  assert.ok(result.byStatus.fail > 0);
  assert.equal(auditExitCode(result), 1);
});

test("a measured unit suite satisfies both the P0 and the tests stages", () => {
  // The script reports the unit suite under the `tests` gate; the tests stage
  // must read that same gate, or it stays unknown while P0 already passed.
  const result = run({ tests: true, lint: true, build: true });
  assert.equal(result.stages.find((stage) => stage.id === "p0").status, STAGE_STATUS.PASS);
  assert.equal(result.stages.find((stage) => stage.id === "tests").status, STAGE_STATUS.PASS);
});

test("a failing secret scan fails the security stage", () => {
  const result = run({ secrets: false });
  const security = result.stages.find((stage) => stage.id === "security");
  assert.equal(security.status, STAGE_STATUS.FAIL);
  assert.equal(auditExitCode(result), 1);
});

test("an owner configuration gap is blocked, never a code failure", () => {
  // Empty env: no legal identity, no payment channel. This is a decision to
  // take, not a defect, so no stage may be marked fail and the default exit
  // code stays 0. Strict mode turns the gap into a launch gate.
  const result = run();
  assert.equal(result.byStatus.fail, 0);
  assert.ok(result.byStatus.blocked > 0);
  assert.equal(auditExitCode(result), 0);
  assert.equal(auditExitCode(result, { strict: true }), 1);
  assert.equal(result.stages.find((stage) => stage.id === "services").status, STAGE_STATUS.BLOCKED);
  assert.equal(result.stages.find((stage) => stage.id === "supervision").status, STAGE_STATUS.BLOCKED);
});

test("proven revenue is always zero, never computed", () => {
  assert.equal(run().provenRevenueCents, 0);
  assert.equal(run({ tests: true }).provenRevenueCents, 0);
});

test("monetisation covers the whole price book and reports no invented first market", () => {
  const result = run();
  assert.equal(result.monetisation.currencies, PRICE_BOOK_SIZE);
  assert.equal(
    result.monetisation.checkout + result.monetisation.manual + result.monetisation.prepared + result.monetisation.blocked,
    result.monetisation.currencies,
  );
  assert.equal(result.monetisation.chargeable, result.monetisation.checkout + result.monetisation.manual);
});

test("deployment is never automatic: it needs an explicit proof", () => {
  const result = run();
  assert.equal(result.stages.find((stage) => stage.id === "deploy").status, STAGE_STATUS.ACTION);
});

test("no environment value is copied into the report", () => {
  const secret = "super-secret-value-that-must-not-leak";
  const result = run({}, { BILLING_COOKIE_SECRET: secret, MANUAL_LICENSE_PRIVATE_KEY: secret });
  assert.equal(JSON.stringify(result).includes(secret), false);
});

test("inventory reflects the recomputed registry snapshot", () => {
  const result = run();
  assert.equal(result.inventory.applications, 15);
  assert.equal(result.inventory.criteria.total, 210);
  assert.equal(result.inventory.criteria.proven + result.inventory.criteria.absent + result.inventory.criteria.toVerify, 210);
});
