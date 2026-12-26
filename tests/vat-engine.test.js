import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_VAT_LINES,
  VAT_AMOUNT_DEFAULTS,
  VAT_LINE_DEFAULTS,
  calculateVat,
  buildVatCsv,
  computeAmount,
  computeInvoice,
  normalizeAmountInput,
  normalizeInvoiceInput,
} from "../lib/vat/engine.js";

test("amount conversion goes both ways at the standard rate", () => {
  const fromNet = calculateVat({ value: 100, basis: "ht", ratePct: 20 });
  assert.equal(fromNet.ok, true);
  assert.equal(fromNet.mode, "amount");
  assert.deepEqual(
    { ht: fromNet.result.ht, vat: fromNet.result.vat, ttc: fromNet.result.ttc },
    { ht: 10000, vat: 2000, ttc: 12000 },
  );

  const fromGross = calculateVat({ value: 120, basis: "ttc", ratePct: 20 });
  assert.deepEqual(
    { ht: fromGross.result.ht, vat: fromGross.result.vat, ttc: fromGross.result.ttc },
    { ht: 10000, vat: 2000, ttc: 12000 },
  );
});

test("amount conversion rounds VAT to the nearest minor unit", () => {
  const five = computeAmount({ value: 99.99, basis: "ht", ratePct: 5.5, currency: "EUR" });
  assert.equal(five.vat, 550);
  assert.equal(five.ttc, 10549);

  const two = computeAmount({ value: 50, basis: "ttc", ratePct: 2.1, currency: "EUR" });
  assert.equal(two.ht, 4897);
  assert.equal(two.vat, 103);
  assert.equal(two.ttc, 5000);

  const zero = computeAmount({ value: 0, basis: "ht", ratePct: 20, currency: "EUR" });
  assert.deepEqual([zero.ht, zero.vat, zero.ttc], [0, 0, 0]);

  const exempt = computeAmount({ value: 42, basis: "ht", ratePct: 0, currency: "EUR" });
  assert.deepEqual([exempt.ht, exempt.vat, exempt.ttc], [4200, 0, 4200]);
});

test("amounts use the minor unit of the selected currency", () => {
  const kwd = computeAmount({ value: 1, basis: "ht", ratePct: 20, currency: "KWD" });
  assert.equal(kwd.divisor, 1000);
  assert.deepEqual([kwd.ht, kwd.vat, kwd.ttc], [1000, 200, 1200]);

  const xof = computeAmount({ value: 100, basis: "ht", ratePct: 20, currency: "XOF" });
  assert.equal(xof.divisor, 1);
  assert.deepEqual([xof.ht, xof.vat, xof.ttc], [100, 20, 120]);
});

test("invoice lines are computed per line and grouped by rate", () => {
  const { result } = calculateVat({
    currency: "EUR",
    rounding: "line",
    lines: [
      { quantity: 3, unitPrice: 19.99, basis: "ht", ratePct: 20 },
      { quantity: 1, unitPrice: 10, basis: "ht", ratePct: 5.5 },
    ],
  });

  assert.equal(result.count, 2);
  assert.deepEqual(
    result.lines.map((line) => [line.ht, line.vat, line.ttc]),
    [
      [5997, 1199, 7196],
      [1000, 55, 1055],
    ],
  );
  assert.deepEqual(result.rates.map((rate) => rate.ratePct), [20, 5.5]);
  assert.deepEqual(result.totals, { ht: 6997, vat: 1254, ttc: 8251 });

  const rateSum = result.rates.reduce(
    (acc, rate) => ({
      ht: acc.ht + rate.ht,
      vat: acc.vat + rate.vat,
      ttc: acc.ttc + rate.ttc,
    }),
    { ht: 0, vat: 0, ttc: 0 },
  );
  assert.deepEqual(rateSum, result.totals);
  assert.equal(result.totals.ht + result.totals.vat, result.totals.ttc);
  for (const rate of result.rates) {
    assert.equal(rate.ht + rate.vat, rate.ttc);
  }
});

test("per-line and per-total rounding can differ by a few cents", () => {
  const lines = [
    { quantity: 1, unitPrice: 0.335, basis: "ht", ratePct: 20 },
    { quantity: 1, unitPrice: 0.335, basis: "ht", ratePct: 20 },
    { quantity: 1, unitPrice: 0.335, basis: "ht", ratePct: 20 },
  ];
  const perLine = computeInvoice({ lines, rounding: "line", currency: "EUR" });
  const onTotal = computeInvoice({ lines, rounding: "total", currency: "EUR" });

  assert.deepEqual(perLine.totals, { ht: 102, vat: 21, ttc: 123 });
  assert.deepEqual(onTotal.totals, { ht: 101, vat: 20, ttc: 121 });
  assert.notEqual(perLine.totals.ttc, onTotal.totals.ttc);
  assert.equal(onTotal.totals.ht + onTotal.totals.vat, onTotal.totals.ttc);
});

test("gross-based invoice lines recover the net amount", () => {
  const { result } = calculateVat({
    lines: [{ quantity: 2, unitPrice: 120, basis: "ttc", ratePct: 20 }],
    rounding: "line",
  });
  assert.deepEqual(result.totals, { ht: 20000, vat: 4000, ttc: 24000 });
  assert.equal(result.lines[0].ht, 20000);
});

test("validation reports stable codes and points at the faulty line", () => {
  const empty = calculateVat({});
  assert.equal(empty.ok, false);
  assert.deepEqual(
    empty.errors.map((error) => error.code).sort(),
    ["VAT_FIELD_REQUIRED", "VAT_FIELD_REQUIRED"],
  );

  assert.deepEqual(normalizeAmountInput({ value: "-1", ratePct: 20 }).errors, [
    { field: "value", code: "VAT_FIELD_RANGE" },
  ]);
  assert.deepEqual(normalizeAmountInput({ value: "abc", ratePct: 20 }).errors, [
    { field: "value", code: "VAT_FIELD_INVALID" },
  ]);
  assert.deepEqual(normalizeAmountInput({ value: 1, ratePct: 100 }).errors, [
    { field: "ratePct", code: "VAT_FIELD_RANGE" },
  ]);
  assert.deepEqual(
    normalizeAmountInput({ value: 1, basis: "hors-taxes", ratePct: 20 }).errors,
    [{ field: "basis", code: "VAT_BASIS_INVALID" }],
  );
  assert.deepEqual(normalizeAmountInput({ value: 1, currency: "EU", ratePct: 20 }).errors, [
    { field: "currency", code: "VAT_CURRENCY_INVALID" },
  ]);

  assert.deepEqual(normalizeInvoiceInput({ lines: [] }).errors, [
    { field: "lines", code: "VAT_LINES_REQUIRED" },
  ]);
  assert.deepEqual(
    normalizeInvoiceInput({ lines: Array.from({ length: MAX_VAT_LINES + 1 }, () => ({})) }).errors,
    [{ field: "lines", code: "VAT_TOO_MANY_LINES" }],
  );
  assert.deepEqual(
    normalizeInvoiceInput({
      rounding: "banana",
      lines: [{ quantity: 1, unitPrice: 10, ratePct: 20 }],
    }).errors,
    [{ field: "rounding", code: "VAT_ROUNDING_INVALID" }],
  );
  assert.deepEqual(
    normalizeInvoiceInput({
      lines: [
        { quantity: 1, unitPrice: 10, ratePct: 20 },
        { quantity: "", unitPrice: 10, ratePct: 20 },
      ],
    }).errors,
    [{ field: "lines[1].quantity", code: "VAT_FIELD_REQUIRED" }],
  );
});

test("input coercion accepts commas and spaces, and ignores unknown keys", () => {
  const normalized = normalizeAmountInput({ value: " 1 234,56 ", ratePct: "5,5" });
  assert.equal(normalized.ok, true);
  assert.equal(normalized.input.value, 1234.56);
  assert.equal(normalized.input.ratePct, 5.5);

  const invoice = normalizeInvoiceInput({
    lines: [
      {
        label: "  Conseil  ",
        quantity: "2",
        unitPrice: "99,90",
        basis: "ht",
        ratePct: "20",
        ignored: true,
      },
    ],
  });
  assert.equal(invoice.ok, true);
  assert.equal(invoice.input.lines[0].label, "Conseil");
  assert.equal(invoice.input.lines[0].quantity, 2);
  assert.equal(invoice.input.lines[0].unitPrice, 99.9);
  assert.equal("ignored" in invoice.input.lines[0], false);
});

test("defaults compute without throwing", () => {
  const amount = calculateVat(VAT_AMOUNT_DEFAULTS);
  assert.equal(amount.ok, true);
  assert.equal(amount.result.ttc, 12000);

  const invoice = calculateVat({
    rounding: "line",
    currency: "EUR",
    lines: VAT_LINE_DEFAULTS,
  });
  assert.equal(invoice.ok, true);
  assert.ok(invoice.result.totals.ttc > 0);
});

test("CSV export is BOM-prefixed, formula-safe and aligned with the header", () => {
  const { result } = calculateVat({
    lines: [
      { label: "=SUM(A1)", quantity: 1, unitPrice: 10, basis: "ht", ratePct: 20 },
      { label: "Conseil", quantity: 1, unitPrice: 100, basis: "ht", ratePct: 5.5 },
    ],
    rounding: "line",
  });
  const csv = buildVatCsv(result);
  assert.ok(csv.startsWith("\uFEFF"));
  const rows = csv.replace(/^\uFEFF/, "").trim().split("\r\n");
  assert.equal(
    rows[0],
    '"label";"quantity";"unit_price";"basis";"rate_pct";"ht";"vat";"ttc"',
  );
  assert.ok(rows[1].startsWith('"\'=SUM(A1)"'), "formula injection is neutralised");

  const totalRow = rows[rows.length - 1].split(";");
  assert.equal(totalRow.length, 8);
  assert.equal(totalRow[0], '"TOTAL"');
  assert.equal(totalRow[5], '"110.00"');
  assert.equal(totalRow[6], '"7.50"');
  assert.equal(totalRow[7], '"117.50"');
});

test("CSV uses the currency decimals", () => {
  const { result } = calculateVat({
    currency: "KWD",
    lines: [{ quantity: 1, unitPrice: 1, basis: "ht", ratePct: 20 }],
    rounding: "line",
  });
  const csv = buildVatCsv(result).replace(/^\uFEFF/, "");
  assert.match(csv, /"1.000"/);
  assert.match(csv, /"0.200"/);
  assert.match(csv, /"1.200"/);
});

test("calculation is deterministic", () => {
  const input = {
    lines: [{ quantity: 3, unitPrice: 12.5, basis: "ttc", ratePct: 10 }],
    rounding: "total",
  };
  assert.deepEqual(calculateVat(input), calculateVat(input));
});
