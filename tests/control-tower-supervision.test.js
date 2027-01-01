import test from "node:test";
import assert from "node:assert/strict";
import {
  summarizeSupervision,
  SUPERVISION_PATH,
  CHECK_STATUS,
  VERDICT,
} from "../lib/control-tower/supervision.js";
import { controlTowerCopy } from "../lib/control-tower/snapshot.js";

const LEGAL_ENV = Object.freeze({
  LEGAL_ENTITY_NAME: "DAHKA",
  LEGAL_ENTITY_ADDRESS: "1 rue de Test, Paris",
  LEGAL_CONTACT_EMAIL: "contact@example.com",
  LEGAL_PUBLICATION_DIRECTOR: "N. Dahka",
  LEGAL_HOST_NAME: "Vercel",
  LEGAL_HOST_ADDRESS: "440 N Barranca Ave, Covina",
});

const ONLINE_ENV = Object.freeze({
  BILLING_ENABLED: "true",
  STRIPE_SECRET_KEY: "sk_test_placeholder",
  STRIPE_PRICE_PRO_MONTHLY: "price_placeholder",
});

const FULL_ENV = Object.freeze({
  ...LEGAL_ENV,
  ...ONLINE_ENV,
  MANUAL_LICENSES: "true",
  BILLING_COOKIE_SECRET: "0123456789abcdef0123456789abcdef",
  BILLING_SALES_EMAIL: "sales@example.com",
  LEADS_WEBHOOK_URL: "https://example.com/leads",
  EMAILS_ENABLED: "true",
  EMAIL_WEBHOOK_URL: "https://example.com/mail",
  EMAIL_FROM: "no-reply@example.com",
  UPSTASH_REDIS_REST_URL: "https://cache.example.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "upstash-token-placeholder",
  ACCOUNTS_ENABLED: "true",
  DATABASE_URL: "configured-database-url-for-test",
  CRON_SECRET: "0123456789abcdef012345",
});

const HEALTHY_WORKER = Object.freeze({
  status: "ok",
  aiBinding: "configured",
  chatLimiter: "configured",
  inference: "not_probed",
  model: "@cf/qwen/qwen3.8-27b",
});

const PROBE_OK = Object.freeze({ ok: true, latencyMs: 412, code: null });

function checkOf(supervision, id) {
  return supervision.checks.find((entry) => entry.id === id);
}

test("a fully measured environment is healthy", () => {
  const supervision = summarizeSupervision({
    env: FULL_ENV,
    workerHealth: HEALTHY_WORKER,
    chatProbe: PROBE_OK,
    inferenceProbe: PROBE_OK,
    now: () => "2026-12-31T18:00:00.000Z",
  });
  assert.equal(supervision.verdict, VERDICT.HEALTHY);
  assert.equal(supervision.measuredAt, "2026-12-31T18:00:00.000Z");
  assert.deepEqual(supervision.proofGaps, []);
  assert.deepEqual(supervision.revenueBlocked, []);
  assert.deepEqual(supervision.probes, {
    workerHealth: true,
    engine: "ok",
    inference: "ok",
  });
  assert.equal(supervision.summary.fail, 0);
  assert.equal(supervision.summary.total, supervision.checks.length);
});

test("an unreachable Worker breaks the verdict", () => {
  const supervision = summarizeSupervision({ env: FULL_ENV, workerHealth: null });
  assert.equal(supervision.verdict, VERDICT.BROKEN);
  assert.equal(checkOf(supervision, "worker_reachable").status, CHECK_STATUS.FAIL);
  assert.equal(checkOf(supervision, "inference_engine").status, CHECK_STATUS.UNKNOWN);
  assert.equal(checkOf(supervision, "rate_limiter").status, CHECK_STATUS.UNKNOWN);
  assert.equal(supervision.probes.workerHealth, false);
});

test("an offline audit marks the Worker unknown, not broken", () => {
  // The CLI audit never probes the network. Absence of a measurement is not a
  // failure: it must not turn every offline audit into a broken service.
  const supervision = summarizeSupervision({
    env: FULL_ENV,
    workerHealth: null,
    networkAttempted: false,
  });
  assert.notEqual(supervision.verdict, VERDICT.BROKEN);
  assert.equal(checkOf(supervision, "worker_reachable").status, CHECK_STATUS.UNKNOWN);
  assert.ok(supervision.proofGaps.includes("worker_reachable"));
});

test("a Worker without an AI binding fails the inference engine check", () => {
  const supervision = summarizeSupervision({
    env: FULL_ENV,
    workerHealth: { ...HEALTHY_WORKER, aiBinding: "missing" },
    inferenceProbe: PROBE_OK,
  });
  assert.equal(checkOf(supervision, "inference_engine").status, CHECK_STATUS.FAIL);
  assert.equal(supervision.verdict, VERDICT.BROKEN);
});

test("unproven inference outranks a configuration gap", () => {
  // Production on 31/12/2026: Worker healthy, /health says inference=not_probed,
  // online checkout off. The board must say "unverified", not a comfortable
  // "degraded" that buries a possibly dead model.
  const supervision = summarizeSupervision({
    env: FULL_ENV,
    workerHealth: HEALTHY_WORKER,
  });
  assert.equal(checkOf(supervision, "inference_proven").status, CHECK_STATUS.UNKNOWN);
  assert.equal(supervision.verdict, VERDICT.UNVERIFIED);
  assert.deepEqual(supervision.proofGaps, ["inference_proven"]);
  assert.deepEqual(supervision.probes, {
    workerHealth: true,
    engine: "not_run",
    inference: "not_run",
  });
});

test("a failed inference probe breaks the verdict and keeps the upstream code", () => {
  const supervision = summarizeSupervision({
    env: FULL_ENV,
    workerHealth: HEALTHY_WORKER,
    inferenceProbe: { ok: false, latencyMs: 25003, code: "UPSTREAM_TIMEOUT" },
  });
  const probe = checkOf(supervision, "inference_proven");
  assert.equal(probe.status, CHECK_STATUS.FAIL);
  assert.match(probe.evidence, /UPSTREAM_TIMEOUT/);
  assert.equal(supervision.verdict, VERDICT.BROKEN);
  assert.equal(supervision.probes.inference, "fail");
});

test("a manual-only payment path is degraded, not broken", () => {
  const manualOnly = Object.fromEntries(
    Object.entries(FULL_ENV).filter(([key]) => !(key in ONLINE_ENV)),
  );
  const supervision = summarizeSupervision({
    env: manualOnly,
    workerHealth: HEALTHY_WORKER,
    inferenceProbe: PROBE_OK,
  });
  const payment = checkOf(supervision, "payment_path");
  assert.equal(payment.status, CHECK_STATUS.DEGRADED);
  assert.match(payment.nextAction, /billing:rollout/);
  assert.deepEqual(supervision.revenueBlocked, []);
  assert.equal(supervision.verdict, VERDICT.DEGRADED);
});

test("missing legal identity fails the compliance check", () => {
  const supervision = summarizeSupervision({
    env: { LEADS_WEBHOOK_URL: "https://example.com/leads" },
    workerHealth: HEALTHY_WORKER,
    inferenceProbe: PROBE_OK,
  });
  const legal = checkOf(supervision, "legal_identity");
  assert.equal(legal.status, CHECK_STATUS.FAIL);
  assert.match(legal.evidence, /0\/6/);
  assert.equal(checkOf(supervision, "lead_capture").status, CHECK_STATUS.FAIL);
  assert.deepEqual(supervision.revenueBlocked, [
    "legal_identity",
    "lead_capture",
    "payment_path",
  ]);
  assert.equal(supervision.verdict, VERDICT.DEGRADED);
});

test("growth and platform gaps are reported as degraded, never as green", () => {
  const supervision = summarizeSupervision({
    env: LEGAL_ENV,
    workerHealth: HEALTHY_WORKER,
    inferenceProbe: PROBE_OK,
  });
  for (const id of [
    "retention_emails",
    "usage_store",
    "accounts_store",
    "dunning_cron",
  ]) {
    assert.equal(checkOf(supervision, id).status, CHECK_STATUS.DEGRADED, id);
    assert.ok(checkOf(supervision, id).nextAction, id);
  }
});

test("every check carries evidence and the payload never echoes an env value", () => {
  const supervision = summarizeSupervision({
    env: FULL_ENV,
    workerHealth: HEALTHY_WORKER,
    inferenceProbe: PROBE_OK,
  });
  const serialized = JSON.stringify(supervision);
  for (const entry of supervision.checks) {
    assert.ok(entry.evidence.length > 0, entry.id);
    assert.ok(["owner", "agent", "platform"].includes(entry.owner), entry.id);
  }
  for (const value of [
    FULL_ENV.CRON_SECRET,
    FULL_ENV.DATABASE_URL,
    FULL_ENV.UPSTASH_REDIS_REST_TOKEN,
    FULL_ENV.BILLING_COOKIE_SECRET,
    FULL_ENV.LEGAL_CONTACT_EMAIL,
  ]) {
    assert.equal(serialized.includes(value), false, value);
  }
});

test("the supervision path is published and localised in fr, en and ar", () => {
  assert.equal(SUPERVISION_PATH, "/api/control-tower/supervision");
  const fr = controlTowerCopy("fr").supervision;
  for (const locale of ["fr", "en", "ar", "dz"]) {
    const copy = controlTowerCopy(locale).supervision;
    assert.ok(copy.title.length > 0, locale);
    assert.ok(copy.note.length > 0, locale);
    assert.equal(Object.keys(copy.check).length, 11, locale);
    assert.deepEqual(
      Object.keys(copy.check).sort(),
      Object.keys(fr.check).sort(),
      locale,
    );
    for (const verdict of Object.keys(fr.verdict))
      assert.ok(copy.verdict[verdict], `${locale}.${verdict}`);
    for (const status of Object.keys(fr.status))
      assert.ok(copy.status[status], `${locale}.${status}`);
  }
});

test("a declared binding alone is degraded, never healthy", () => {
  // The exact lie of 31/12/2026: /health announced aiBinding=configured while
  // every chat answered 503. A self-description must not paint the engine green.
  const supervision = summarizeSupervision({
    env: FULL_ENV,
    workerHealth: HEALTHY_WORKER,
  });
  const engine = checkOf(supervision, "inference_engine");
  assert.equal(engine.status, CHECK_STATUS.DEGRADED);
  assert.match(engine.evidence, /aucun aller-retour n'a été mesuré/);
  assert.notEqual(supervision.verdict, VERDICT.HEALTHY);
});

test("a real failing round-trip fails the engine and keeps the upstream code", () => {
  const supervision = summarizeSupervision({
    env: FULL_ENV,
    workerHealth: HEALTHY_WORKER,
    chatProbe: { ok: false, status: 503, latencyMs: 240, code: "UPSTREAM_503" },
  });
  const engine = checkOf(supervision, "inference_engine");
  assert.equal(engine.status, CHECK_STATUS.FAIL);
  assert.match(engine.evidence, /503/);
  assert.match(engine.evidence, /UPSTREAM_503/);
  assert.equal(supervision.verdict, VERDICT.BROKEN);
  assert.equal(supervision.probes.engine, "fail");
});
