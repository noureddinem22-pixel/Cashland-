import test from "node:test";
import assert from "node:assert/strict";
import { formatAmount } from "../lib/billing/format.js";

test("formats two-decimal currencies from minor units", () => {
  assert.match(formatAmount(999, "eur"), /9,99/);
});

test("does not divide zero-decimal currencies", () => {
  const formatted = formatAmount(1000, "jpy");
  assert.ok(formatted.includes("000"));
  assert.ok(!formatted.includes("10,00"));
});

test("handles an unknown currency code without throwing", () => {
  const formatted = formatAmount(500, "zzz");
  assert.ok(formatted.includes("5"));
  assert.ok(formatted.includes("ZZZ"));
});

test("uses three decimals for mill-based currencies", () => {
  const formatted = formatAmount(1234, "kwd");
  assert.ok(formatted.includes("1,234"), formatted);
});
