import test from "node:test";
import assert from "node:assert/strict";
import { currencyDecimals, currencyDivisor, formatAmount } from "../lib/billing/format.js";

test("currencyDivisor normalizes currency case", () => {
  assert.equal(currencyDivisor("KWD"), 1000);
  assert.equal(currencyDivisor("kwd"), 1000);
  assert.equal(currencyDivisor("JPY"), 1);
  assert.equal(currencyDivisor("EUR"), 100);
});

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

test("matches the official ISO 4217 minor units", () => {
  const zero = ["BIF", "CLP", "DJF", "GNF", "ISK", "JPY", "KMF", "KRW", "PYG", "RWF", "UGX", "UYI", "VND", "VUV", "XAF", "XOF", "XPF"];
  const three = ["BHD", "IQD", "JOD", "KWD", "LYD", "OMR", "TND"];
  const four = ["CLF", "UYW"];
  for (const code of zero) assert.equal(currencyDivisor(code), 1, code);
  for (const code of three) assert.equal(currencyDivisor(code), 1000, code);
  for (const code of four) assert.equal(currencyDivisor(code), 10000, code);
  assert.deepEqual(zero.map(currencyDecimals), zero.map(() => 0));
  assert.deepEqual(four.map(currencyDecimals), [4, 4]);
});

test("ISO 4217 keeps two decimals for MGA even though CLDR displays none", () => {
  assert.equal(currencyDivisor("MGA"), 100);
  assert.equal(currencyDecimals("MGA"), 2);
});

test("formats four-decimal currencies without losing a unit", () => {
  assert.match(formatAmount(12345, "clf"), /1,2345/);
});
