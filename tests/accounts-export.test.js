import test from "node:test";
import assert from "node:assert/strict";
import { centsToDecimal, toInvoiceCsv } from "../lib/accounts/export.js";

const HEADER =
  "invoice_number,issued_at,fiscal_year,sequence,provider,provider_invoice_id,status,currency,amount_paid,amount_due,customer_id,recorded_at";

test("centsToDecimal converts integer cents and tolerates empty values", () => {
  assert.equal(centsToDecimal(4900), "49.00");
  assert.equal(centsToDecimal(0), "0.00");
  assert.equal(centsToDecimal(-150), "-1.50");
  assert.equal(centsToDecimal(null), "");
  assert.equal(centsToDecimal(undefined), "");
  assert.equal(centsToDecimal("abc"), "");
});

test("centsToDecimal respects zero and three decimal currencies", () => {
  assert.equal(centsToDecimal(6500, "xof"), "6500");
  assert.equal(centsToDecimal(3500, "kwd"), "3.500");
  assert.equal(centsToDecimal(299990, "tnd"), "299.990");
});

test("toInvoiceCsv formats each row in its own currency", () => {
  const csv = toInvoiceCsv([
    {
      invoice_number: "DAHKA-2026-0003",
      currency: "kwd",
      amount_paid: 3500,
      amount_due: 0,
    },
    {
      invoice_number: "DAHKA-2026-0004",
      currency: "xof",
      amount_paid: 6500,
      amount_due: 0,
    },
  ]);
  const lines = csv.split("\n");
  assert.match(lines[1], /,kwd,3\.500,0\.000,/);
  assert.match(lines[2], /,xof,6500,0,/);
});

test("toInvoiceCsv emits a header when the ledger is empty", () => {
  assert.equal(toInvoiceCsv([]), `${HEADER}\n`);
  assert.equal(toInvoiceCsv(null), `${HEADER}\n`);
});

test("toInvoiceCsv renders dates, amounts and nulls", () => {
  const csv = toInvoiceCsv([
    {
      invoice_number: "DAHKA-2026-0001",
      issued_at: new Date("2026-06-01T10:00:00.000Z"),
      fiscal_year: 2026,
      sequence: 1,
      provider: "stripe",
      provider_invoice_id: "in_1",
      status: "paid",
      currency: "eur",
      amount_paid: 4900,
      amount_due: 0,
      customer_id: "cust_1",
      recorded_at: "2026-06-01T10:00:01.000Z",
    },
  ]);

  const line = csv.split("\n")[1];
  assert.equal(
    line,
    "DAHKA-2026-0001,2026-06-01T10:00:00.000Z,2026,1,stripe,in_1,paid,eur,49.00,0.00,cust_1,2026-06-01T10:00:01.000Z",
  );
});

test("toInvoiceCsv quotes separators, quotes and newlines", () => {
  const csv = toInvoiceCsv(
    [
      {
        invoice_number: "DAHKA-2026-0002",
        provider_invoice_id: 'in_"odd",value',
        status: "paid\nlate",
      },
    ],
    { separator: ";" },
  );

  assert.match(csv, /"in_""odd"",value"/);
  assert.match(csv, /"paid\nlate"/);
});

test("toInvoiceCsv neutralizes spreadsheet formulas", () => {
  const csv = toInvoiceCsv([
    { invoice_number: '=HYPERLINK("http://evil")', status: "@SUM(1)" },
  ]);

  assert.match(csv, /"'=HYPERLINK\(""http:\/\/evil""\)"/);
  assert.match(csv, /'@SUM\(1\)/);
});

test("toInvoiceCsv accepts a custom end of line", () => {
  const csv = toInvoiceCsv([], { eol: "\r\n" });
  assert.equal(csv, `${HEADER}\r\n`);
});
