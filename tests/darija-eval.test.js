import test from "node:test";
import assert from "node:assert/strict";

import {
  DARIJA_GOLD_SET,
  DARIJA_THRESHOLD,
  evaluateLanguageDetection,
} from "../lib/ai/eval/darija.js";

test("Darija gold set covers the four expected labels", () => {
  assert.equal(DARIJA_GOLD_SET.length, 42);
  assert.ok(Object.isFrozen(DARIJA_GOLD_SET));
  const labels = new Set(DARIJA_GOLD_SET.map((sample) => sample.expected));
  assert.deepEqual([...labels].sort(), ["ar", "darija", "en", "fr"]);
});

test("the shipped detector clears the Darija threshold", () => {
  const report = evaluateLanguageDetection();
  assert.equal(report.total, 42);
  assert.equal(report.correct, 42);
  assert.equal(report.accuracy, 1);
  assert.equal(report.threshold, DARIJA_THRESHOLD);
  assert.equal(report.passed, true);
  assert.deepEqual(report.failures, []);
  assert.equal(report.byLabel.darija.total, 16);
});

test("a weak detector is reported with confusions and failures", () => {
  const report = evaluateLanguageDetection(() => ({ language: "fr" }));
  assert.equal(report.correct, 10);
  assert.equal(report.passed, false);
  assert.ok(report.accuracy < DARIJA_THRESHOLD);
  assert.ok(report.failures.length > 0);
  assert.ok(report.confusions.length > 0);
  assert.equal(report.byLabel.fr.correct, 10);
});

test("invalid detectors and samples are rejected", () => {
  assert.throws(() => evaluateLanguageDetection(null), TypeError);
  assert.throws(() => evaluateLanguageDetection(() => ({}), []), TypeError);
});
