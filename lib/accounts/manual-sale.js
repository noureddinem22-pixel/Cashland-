import { createHash } from "node:crypto";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const CURRENCY = /^[a-z]{3}$/;

export function manualCustomerId(email) {
  const digest = createHash("sha256")
    .update(String(email).trim().toLowerCase())
    .digest("hex");
  return `manual:${digest.slice(0, 32)}`;
}

export async function recordManualSale({
  repository,
  email,
  licenseId,
  amount,
  currency = "eur",
  issuedAt = new Date(),
}) {
  if (!repository) throw new TypeError("repository is required");
  const normalizedEmail = String(email ?? "").trim();
  if (!EMAIL.test(normalizedEmail)) throw new Error("INVALID_EMAIL");
  if (!licenseId) throw new Error("LICENSE_ID_REQUIRED");
  if (!Number.isInteger(amount) || amount <= 0) throw new Error("INVALID_AMOUNT");
  const code = String(currency).toLowerCase();
  if (!CURRENCY.test(code)) throw new Error("INVALID_CURRENCY");

  const customer = await repository.upsertCustomer({
    email: normalizedEmail,
    provider: "manual",
    providerCustomerId: manualCustomerId(normalizedEmail),
  });
  if (!customer?.id) throw new Error("CUSTOMER_NOT_PERSISTED");

  const recorded = await repository.recordInvoice({
    provider: "manual",
    providerInvoiceId: String(licenseId),
    customerId: customer.id,
    status: "paid",
    currency: code,
    amountPaid: amount,
    amountDue: 0,
    issuedAt,
  });

  return { customer, invoice: recorded.invoice, created: recorded.created };
}
