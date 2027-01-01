import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  buildUniverseMap,
  universeCopy,
  UNIVERSE_NODE_IDS,
  UNIVERSE_STATUS,
} from "../lib/universe/map.js";

const vercelEnv = JSON.parse(
  readFileSync(new URL("../vercel.json", import.meta.url), "utf8"),
).env;

const LEGAL = {
  LEGAL_ENTITY_NAME: "DAHKA SAS",
  LEGAL_ENTITY_ADDRESS: "1 rue de la Paix, 75002 Paris",
  LEGAL_CONTACT_EMAIL: "contact@dahka.example",
  LEGAL_PUBLICATION_DIRECTOR: "N. Dahka",
  LEGAL_HOST_NAME: "Vercel Inc.",
  LEGAL_HOST_ADDRESS: "440 N Barranca Ave, Covina, CA",
};

const node = (map, id) => map.nodes.find((entry) => entry.id === id);

test("the map mirrors the blueprint graph exactly", () => {
  const map = buildUniverseMap({ env: {}, now: "T" });
  assert.deepEqual(
    map.nodes.map((entry) => entry.id),
    [...UNIVERSE_NODE_IDS],
  );
  assert.equal(map.nodes.length, 12);
  const edges = new Set(map.edges.map((edge) => `${edge.from}>${edge.to}`));
  for (const expected of [
    "universe>tower",
    "tower>dahka_ai",
    "tower>boalem_ai",
    "tower>aura_capital",
    "dahka_ai>commercial",
    "commercial>payments",
    "commercial>licences",
    "commercial>affiliations",
    "payments>revenue",
    "licences>revenue",
    "affiliations>revenue",
    "revenue>mrr_arr",
    "mrr_arr>dashboard",
  ]) {
    assert.ok(edges.has(expected), expected);
  }
});

test("the map is deterministic for a fixed environment", () => {
  const a = buildUniverseMap({ env: { ...vercelEnv, ...LEGAL }, now: "T" });
  const b = buildUniverseMap({ env: { ...vercelEnv, ...LEGAL }, now: "T" });
  assert.deepEqual(a, b);
});

test("MRR and ARR are never invented", () => {
  for (const env of [{}, { ...vercelEnv, ...LEGAL }]) {
    const map = buildUniverseMap({ env, now: "T" });
    assert.equal(map.summary.provenRevenueCents, 0);
    assert.equal(map.summary.mrrMeasurable, false);
    const mrr = node(map, "mrr_arr");
    assert.equal(mrr.status, UNIVERSE_STATUS.UNKNOWN);
    assert.ok(!("mrrCents" in mrr) && !("arrCents" in mrr));
    assert.match(mrr.evidence, /non mesurable/);
  }
});

test("an empty environment cannot monetize and reports it", () => {
  const map = buildUniverseMap({ env: {}, now: "T" });
  assert.equal(map.summary.monetizable, false);
  assert.equal(node(map, "revenue").status, UNIVERSE_STATUS.BLOCKED);
  assert.equal(node(map, "payments").status, UNIVERSE_STATUS.BLOCKED);
  assert.equal(node(map, "licences").status, UNIVERSE_STATUS.BLOCKED);
  assert.equal(node(map, "universe").status, UNIVERSE_STATUS.DEGRADED);
});

test("a configured manual channel makes revenue sellable but not proven", () => {
  const map = buildUniverseMap({ env: { ...vercelEnv, ...LEGAL }, now: "T" });
  assert.equal(map.summary.monetizable, true);
  assert.equal(map.summary.sellableCurrencies, map.summary.totalCurrencies);
  assert.equal(node(map, "revenue").status, UNIVERSE_STATUS.READY);
  assert.equal(map.summary.provenRevenueCents, 0);
  // Channels are still not "ready": checkout closed, key unverifiable server-side.
  assert.notEqual(node(map, "licences").status, UNIVERSE_STATUS.READY);
});

test("licences follow the real offline key state when provided", () => {
  const base = { ...vercelEnv, ...LEGAL };
  const good = buildUniverseMap({
    env: base,
    keyState: { present: true, matches: true, code: "OK" },
    now: "T",
  });
  assert.equal(node(good, "licences").status, UNIVERSE_STATUS.READY);

  const bad = buildUniverseMap({
    env: base,
    keyState: { present: false, matches: false, code: "MISSING_PRIVATE_KEY" },
    now: "T",
  });
  assert.equal(node(bad, "licences").status, UNIVERSE_STATUS.BLOCKED);
  assert.match(node(bad, "licences").evidence, /MISSING_PRIVATE_KEY/);
});

test("DAHKA AI reflects the measured inference probe, never a declaration", () => {
  const unmeasured = buildUniverseMap({ env: {}, now: "T" });
  assert.equal(node(unmeasured, "dahka_ai").status, UNIVERSE_STATUS.UNKNOWN);

  const ok = buildUniverseMap({
    env: {},
    inferenceProbe: { ok: true, latencyMs: 120 },
    now: "T",
  });
  assert.equal(node(ok, "dahka_ai").status, UNIVERSE_STATUS.READY);

  const ko = buildUniverseMap({
    env: {},
    inferenceProbe: { ok: false, code: "UPSTREAM_503" },
    now: "T",
  });
  assert.equal(node(ko, "dahka_ai").status, UNIVERSE_STATUS.BLOCKED);
  assert.match(node(ko, "dahka_ai").evidence, /UPSTREAM_503/);
});

test("the map never echoes an environment secret", () => {
  const map = buildUniverseMap({
    env: {
      STRIPE_SECRET_KEY: "sk_live_SUPERSECRET",
      POLAR_ACCESS_TOKEN: "polar_T0PSECRET",
    },
    now: "T",
  });
  const json = JSON.stringify(map);
  assert.ok(!json.includes("sk_live_SUPERSECRET"));
  assert.ok(!json.includes("polar_T0PSECRET"));
  assert.ok(!json.match(/secret|token|password/i));
});

test("universe copy exists in fr, en and ar with the same keys", () => {
  const fr = universeCopy("fr");
  const en = universeCopy("en");
  const ar = universeCopy("ar");
  for (const copy of [fr, en, ar]) {
    assert.ok(copy.title.length > 0);
    assert.deepEqual(Object.keys(copy.labels).sort(), [...UNIVERSE_NODE_IDS].sort());
    assert.deepEqual(Object.keys(copy.status).sort(), [
      "blocked",
      "degraded",
      "ready",
      "unknown",
    ]);
  }
  assert.deepEqual(universeCopy("dz"), ar);
  assert.notEqual(fr.title, en.title);
});

test("GET /api/control-tower serves the universe map without secrets", async () => {
  const { GET } = await import("../app/api/control-tower/route.js");
  const res = await GET();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  const body = await res.json();
  assert.equal(body.universe.nodes.length, 12);
  assert.equal(body.universe.summary.provenRevenueCents, 0);
  assert.equal(body.universe.summary.mrrMeasurable, false);
  assert.ok(!JSON.stringify(body).match(/secret|token|password/i));
});
