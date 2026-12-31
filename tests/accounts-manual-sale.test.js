import test from "node:test";
import assert from "node:assert/strict";
import { manualCustomerId, recordManualSale } from "../lib/accounts/manual-sale.js";

function fakeRepository() {
  const calls = [];
  return {
    calls,
    async upsertCustomer(input) {
      calls.push(["upsertCustomer", input]);
      return { id: "cust_1" };
    },
    async recordInvoice(input) {
      calls.push(["recordInvoice", input]);
      return {
        invoice: { invoice_number: "DAHKA-2026-0001" },
        created: true,
      };
    },
  };
}

test("manualCustomerId is stable, prefixed and does not leak the e-mail", () => {
  const id = manualCustomerId("Buyer@Example.com ");
  assert.match(id, /^manual:[a-f0-9]{32}$/);
  assert.equal(id, manualCustomerId("buyer@example.com"));
  assert.equal(id.includes("buyer"), false);
});

test("recordManualSale upserts the customer and archives a paid invoice", async () => {
  const repository = fakeRepository();
  const issuedAt = new Date("2026-06-01T10:00:00.000Z");

  const sale = await recordManualSale({
    repository,
    email: "buyer@example.com",
    licenseId: "manual:pro:1:nonce-123456",
    amount: 9900,
    currency: "EUR",
    issuedAt,
  });

  assert.equal(sale.invoice.invoice_number, "DAHKA-2026-0001");
  assert.equal(sale.created, true);
  const [customerCall, invoiceCall] = repository.calls;
  assert.equal(customerCall[1].provider, "manual");
  assert.match(customerCall[1].providerCustomerId, /^manual:/);
  assert.equal(invoiceCall[1].provider, "manual");
  assert.equal(invoiceCall[1].providerInvoiceId, "manual:pro:1:nonce-123456");
  assert.equal(invoiceCall[1].status, "paid");
  assert.equal(invoiceCall[1].currency, "eur");
  assert.equal(invoiceCall[1].amountPaid, 9900);
  assert.equal(invoiceCall[1].amountDue, 0);
  assert.equal(invoiceCall[1].issuedAt, issuedAt);
});

test("recordManualSale reports an existing invoice without a second sale", async () => {
  const repository = fakeRepository();
  repository.recordInvoice = async () => ({
    invoice: { invoice_number: "DAHKA-2026-0002" },
    created: false,
  });

  const sale = await recordManualSale({
    repository,
    email: "buyer@example.com",
    licenseId: "manual:pro:1:nonce-123456",
    amount: 9900,
  });

  assert.equal(sale.created, false);
  assert.equal(sale.invoice.invoice_number, "DAHKA-2026-0002");
});

test("recordManualSale rejects invalid input before touching the database", async () => {
  const repository = fakeRepository();

  await assert.rejects(
    () =>
      recordManualSale({
        repository,
        email: "not-an-email",
        licenseId: "x",
        amount: 100,
      }),
    /INVALID_EMAIL/,
  );
  await assert.rejects(
    () => recordManualSale({ repository, email: "a@b.co", amount: 100 }),
    /LICENSE_ID_REQUIRED/,
  );
  await assert.rejects(
    () => recordManualSale({ repository, email: "a@b.co", licenseId: "x", amount: 0 }),
    /INVALID_AMOUNT/,
  );
  await assert.rejects(
    () => recordManualSale({ repository, email: "a@b.co", licenseId: "x", amount: 10.5 }),
    /INVALID_AMOUNT/,
  );
  await assert.rejects(
    () =>
      recordManualSale({
        repository,
        email: "a@b.co",
        licenseId: "x",
        amount: 100,
        currency: "euros",
      }),
    /INVALID_CURRENCY/,
  );
  // A three-letter code outside the price book used to pass: the ledger export
  // would store it and currencyDivisor would silently assume 2 decimals.
  await assert.rejects(
    () =>
      recordManualSale({
        repository,
        email: "a@b.co",
        licenseId: "x",
        amount: 100,
        currency: "xyz",
      }),
    /INVALID_CURRENCY/,
  );
  await assert.rejects(
    () => recordManualSale({ email: "a@b.co", licenseId: "x", amount: 100 }),
    TypeError,
  );
  assert.equal(repository.calls.length, 0);
});

test("recordManualSale fails when the customer row is not persisted", async () => {
  const repository = fakeRepository();
  repository.upsertCustomer = async () => null;

  await assert.rejects(
    () => recordManualSale({ repository, email: "a@b.co", licenseId: "x", amount: 100 }),
    /CUSTOMER_NOT_PERSISTED/,
  );
});
