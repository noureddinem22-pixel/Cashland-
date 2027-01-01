import assert from "node:assert/strict";
import test from "node:test";
import { buildLeadQueue, formatLeadQueue } from "../lib/leads/queue.js";

const NOW = new Date("2027-01-01T12:00:00.000Z");

function lead(overrides = {}) {
  return {
    reference: "DHK-20261230-ABCDEF",
    status: "new",
    created_at: "2026-12-30T12:00:00.000Z",
    plan: "pro",
    interval: "yearly",
    currency: "eur",
    name: "Amine",
    company: "Boutique",
    email: "amine@example.test",
    ...overrides,
  };
}

test("the queue keeps open leads in order of what to do next", () => {
  const queue = buildLeadQueue(
    [
      lead({ reference: "DHK-20261230-AAAAAA", status: "new" }),
      lead({ reference: "DHK-20261229-BBBBBB", status: "qualified" }),
      lead({ reference: "DHK-20261201-CCCCCC", status: "won" }),
    ],
    { now: NOW },
  );
  assert.deepEqual(
    queue.open.map((row) => row.reference),
    ["DHK-20261230-AAAAAA", "DHK-20261229-BBBBBB"],
  );
  assert.deepEqual(
    queue.open.map((row) => row.next),
    ["contacted", "won"],
  );
  assert.equal(queue.counts.won, 1);
  assert.equal(queue.conversion, 33.3);
});

test("a closed lead is never proposed again", () => {
  const queue = buildLeadQueue([lead({ status: "archived" })], { now: NOW });
  assert.equal(queue.open.length, 0);
  assert.equal(queue.rows[0].next, "");
});

test("age is computed in whole days and never guessed", () => {
  const queue = buildLeadQueue(
    [lead(), lead({ reference: "DHK-20261231-AAAAAA", created_at: "" })],
    { now: NOW },
  );
  assert.equal(queue.rows[0].ageDays, 2);
  assert.equal(queue.rows[1].ageDays, null);
});

test("an empty pipeline reports no conversion instead of zero percent", () => {
  const queue = buildLeadQueue([], { now: NOW });
  assert.equal(queue.total, 0);
  assert.equal(queue.conversion, null);
  assert.match(formatLeadQueue(queue), /Aucun lead à traiter/);
});

test("the printed queue carries the command that advances each lead", () => {
  const text = formatLeadQueue(buildLeadQueue([lead()], { now: NOW }));
  assert.match(text, /DHK-20261230-ABCDEF {2}2 j {2}new {2}pro yearly EUR/);
  assert.match(
    text,
    /npm run leads:status -- --reference DHK-20261230-ABCDEF --status contacted/,
  );
  assert.match(text, /license:issue .* --lead <référence>/);
});

test("leads follow the same database rule as invoices and identities", async () => {
  const { getLeadsDatabaseConfig } = await import("../lib/leads-store.js");
  const both = getLeadsDatabaseConfig({
    DATABASE_URL: "postgres://explicit@db.test:5432/app",
    POSTGRES_URL: "postgres://integration@db.test:5432/app",
  });
  assert.equal(both.connectionString, "postgres://explicit@db.test:5432/app");
  assert.equal(
    getLeadsDatabaseConfig({ POSTGRES_URL: "postgres://integration@db.test:5432/app" })
      .connectionString,
    "postgres://integration@db.test:5432/app",
  );
  assert.equal(getLeadsDatabaseConfig({}).configured, false);
});
