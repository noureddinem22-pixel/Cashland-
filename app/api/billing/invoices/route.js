import { randomUUID } from "node:crypto";
import { getBillingConfig } from "../../../../lib/billing/config.js";
import { getEntitlement } from "../../../../lib/billing/entitlement.js";
import { listInvoices } from "../../../../lib/billing/stripe.js";
import { jsonError, jsonOk } from "../../../../lib/http.js";
import { isSameOrigin } from "../../../../lib/origin.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

function sanitizeInvoice(invoice) {
  return {
    id: invoice.id || null,
    number: invoice.number || null,
    status: invoice.status || null,
    currency: invoice.currency || null,
    amountDue: Number(invoice.amount_due) || 0,
    amountPaid: Number(invoice.amount_paid) || 0,
    created: Number(invoice.created) || 0,
    periodStart: Number(invoice.period_start) || 0,
    periodEnd: Number(invoice.period_end) || 0,
    hostedInvoiceUrl: invoice.hosted_invoice_url || null,
    invoicePdf: invoice.invoice_pdf || null,
    description: invoice.description || null,
  };
}

export async function GET(request) {
  const requestId = randomUUID();

  if (!isSameOrigin(request)) {
    return jsonError(
      "Origine de la requête non autorisée.",
      403,
      requestId,
      "CROSS_ORIGIN_FORBIDDEN"
    );
  }

  const config = getBillingConfig();
  if (!config.ready) {
    return jsonError(
      "La facturation n'est pas encore configurée.",
      503,
      requestId,
      "BILLING_NOT_CONFIGURED"
    );
  }

  const entitlement = getEntitlement(request, config.entitlementSecret);
  if (!entitlement) {
    return jsonError(
      "Aucun abonnement actif sur cet appareil.",
      401,
      requestId,
      "NO_ENTITLEMENT"
    );
  }
  if (config.provider !== "stripe") {
    return jsonError(
      "Les factures sont disponibles dans le portail du fournisseur.",
      400,
      requestId,
      "INVOICES_PROVIDER_UNSUPPORTED"
    );
  }
  if (!entitlement.customerId) {
    return jsonError(
      "Aucun client Stripe n'est associé à cet abonnement.",
      400,
      requestId,
      "NO_CUSTOMER"
    );
  }

  try {
    const result = await listInvoices({
      secretKey: config.secretKey,
      customerId: entitlement.customerId,
      limit: 12,
    });
    const invoices = Array.isArray(result?.data)
      ? result.data.map(sanitizeInvoice)
      : [];
    return jsonOk({ invoices, requestId });
  } catch (error) {
    console.error("billing invoices failed", requestId, error?.name || "Error");
    return jsonError(
      "Impossible de récupérer les factures.",
      502,
      requestId,
      "INVOICES_FAILED"
    );
  }
}
