const KEY_PREFIX_LENGTH = 12;

function text(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function isoDate(value) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
  }
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return null;
  return new Date(number < 1e12 ? number * 1000 : number).toISOString();
}

async function resolveCustomer(repository, provider, { providerCustomerId, email }) {
  if (!providerCustomerId) return null;
  if (email) {
    return repository.upsertCustomer({ email, provider, providerCustomerId });
  }
  return repository.getCustomerByProviderId({ provider, providerCustomerId });
}

function result(projected, entities, reason) {
  return { projected, entities, reason };
}

async function projectStripeSubscription(repository, event, mapped) {
  const entitlement = mapped?.entitlement;
  const object = event?.data?.object || {};
  const providerCustomerId = text(entitlement?.customerId);
  const providerSubscriptionId = text(entitlement?.subscriptionId);

  if (!providerCustomerId || !providerSubscriptionId) {
    return result(false, [], "INCOMPLETE_SUBSCRIPTION");
  }

  const customer = await resolveCustomer(repository, "stripe", {
    providerCustomerId,
    email: text(object.customer?.email, object.customer_email, object.metadata?.email),
  });
  if (!customer) return result(false, [], "CUSTOMER_UNRESOLVED");

  const stored = await repository.upsertSubscription({
    customerId: customer.id,
    provider: "stripe",
    providerSubscriptionId,
    status: text(entitlement.status, "inactive"),
    priceId: text(object.items?.data?.[0]?.price?.id, object.plan?.id) || null,
    currentPeriodEnd: isoDate(entitlement.currentPeriodEnd),
    lastEventAt: isoDate(event?.created),
  });
  // A null row means the stored subscription is newer: the event is stale.
  if (!stored) return result(false, ["customer"], "STALE_EVENT");

  return result(true, ["customer", "subscription"]);
}

async function projectStripeInvoice(repository, event, mapped) {
  const object = event?.data?.object || {};
  const providerCustomerId = text(mapped?.customerId);
  const providerSubscriptionId = text(mapped?.subscriptionId);
  if (!providerCustomerId) {
    return result(false, [], "INCOMPLETE_INVOICE");
  }

  const customer = await resolveCustomer(repository, "stripe", {
    providerCustomerId,
    email: text(mapped?.email, object.customer_email, object.customer?.email),
  });
  if (!customer) return result(false, [], "CUSTOMER_UNRESOLVED");

  let subscriptionUpdated = false;
  if (providerSubscriptionId) {
    const status = mapped.action === "payment_failed" ? "past_due" : "active";
    const currentPeriodEnd = isoDate(mapped.periodEnd);
    const lastEventAt = isoDate(event?.created);
    const updated = await repository.updateSubscriptionStatus({
      provider: "stripe",
      providerSubscriptionId,
      status,
      currentPeriodEnd,
      lastEventAt,
    });
    if (!updated) {
      await repository.upsertSubscription({
        customerId: customer.id,
        provider: "stripe",
        providerSubscriptionId,
        status,
        priceId: null,
        currentPeriodEnd,
        lastEventAt,
      });
    }
    subscriptionUpdated = true;
  }

  let invoiceRecorded = false;
  if (mapped?.invoiceId && typeof repository.recordInvoice === "function") {
    try {
      const recorded = await repository.recordInvoice({
        provider: "stripe",
        providerInvoiceId: text(mapped.invoiceId),
        customerId: customer.id,
        status: text(
          mapped.status,
          mapped.action === "payment_failed" ? "payment_failed" : "paid",
        ),
        currency: text(mapped.currency) || null,
        amountPaid: Number.isInteger(mapped.amountPaid) ? mapped.amountPaid : null,
        amountDue: Number.isInteger(mapped.amountDue) ? mapped.amountDue : null,
        periodEnd: isoDate(mapped.periodEnd),
        issuedAt: isoDate(object.created ?? event?.created),
      });
      invoiceRecorded = Boolean(recorded?.invoice);
    } catch {
      // Best effort: a ledger failure must not turn a valid delivery into a retry.
      invoiceRecorded = false;
    }
  }

  if (!subscriptionUpdated && !invoiceRecorded) {
    return result(false, ["customer"], "INCOMPLETE_INVOICE");
  }

  return result(true, [
    "customer",
    ...(subscriptionUpdated ? ["subscription"] : []),
    ...(invoiceRecorded ? ["invoice"] : []),
  ]);
}

async function projectStripeCheckout(repository, event, mapped) {
  const object = event?.data?.object || {};
  const providerCustomerId = text(mapped?.customerId);
  if (!providerCustomerId) return result(false, [], "INCOMPLETE_CHECKOUT");

  const email = text(
    object.customer_details?.email,
    object.customer_email,
    object.metadata?.email,
  );
  if (!email) return result(false, [], "MISSING_EMAIL");

  const customer = await repository.upsertCustomer({
    email,
    provider: "stripe",
    providerCustomerId,
  });
  return customer ? result(true, ["customer"]) : result(false, [], "CUSTOMER_NOT_STORED");
}

async function projectStripeRefund(repository, event, mapped) {
  const object = event?.data?.object || {};
  const providerChargeId = text(mapped?.chargeId, object.id);
  if (!providerChargeId) return result(false, [], "INCOMPLETE_REFUND");
  if (typeof repository.recordRefund !== "function") {
    return result(false, [], "REFUND_STORE_UNAVAILABLE");
  }

  const providerCustomerId = text(mapped?.customerId);
  let customer = null;
  if (providerCustomerId) {
    customer = await resolveCustomer(repository, "stripe", {
      providerCustomerId,
      email: text(object.billing_details?.email, object.receipt_email),
    });
  }

  try {
    const recorded = await repository.recordRefund({
      provider: "stripe",
      providerChargeId,
      providerRefundId: text(object.refunds?.data?.[0]?.id) || null,
      customerId: customer?.id || null,
      amount: Number.isInteger(mapped?.amount) ? mapped.amount : 0,
      amountRefunded: Number.isInteger(mapped?.amountRefunded)
        ? mapped.amountRefunded
        : 0,
      currency: text(mapped?.currency) || null,
      fullRefund: Boolean(mapped?.fullRefund),
      providerCreatedAt: isoDate(event?.created),
    });
    if (!recorded?.refund) return result(false, [], "REFUND_NOT_STORED");
    return result(true, [...(customer ? ["customer"] : []), "refund"]);
  } catch {
    return result(false, [], "REFUND_STORE_FAILED");
  }
}

export async function projectStripeEvent({ repository, event, mapped }) {
  switch (event?.type) {
    case "checkout.session.completed":
      return projectStripeCheckout(repository, event, mapped);
    case "charge.refunded":
      return projectStripeRefund(repository, event, mapped);
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "customer.subscription.paused":
      return projectStripeSubscription(repository, event, mapped);
    case "invoice.paid":
    case "invoice.payment_failed":
      return projectStripeInvoice(repository, event, mapped);
    default:
      return result(false, [], "EVENT_NOT_PROJECTED");
  }
}

async function projectPolarSubscription(repository, data) {
  const providerCustomerId = text(data.customer_id, data.customer?.id);
  const providerSubscriptionId = text(data.id);
  if (!providerCustomerId || !providerSubscriptionId) {
    return result(false, [], "INCOMPLETE_SUBSCRIPTION");
  }

  const customer = await resolveCustomer(repository, "polar", {
    providerCustomerId,
    email: text(data.customer?.email, data.customer_email, data.user?.email),
  });
  if (!customer) return result(false, [], "CUSTOMER_UNRESOLVED");

  await repository.upsertSubscription({
    customerId: customer.id,
    provider: "polar",
    providerSubscriptionId,
    status: text(data.status, "inactive"),
    priceId: text(data.product_id, data.product?.id) || null,
    currentPeriodEnd: isoDate(data.current_period_end ?? data.current_period?.end),
    lastEventAt: isoDate(data.created_at),
  });

  return result(true, ["customer", "subscription"]);
}

async function projectPolarOrder(repository, data) {
  const providerCustomerId = text(data.customer_id, data.customer?.id);
  const providerSubscriptionId = text(data.subscription_id, data.subscription?.id);
  if (!providerCustomerId || !providerSubscriptionId) {
    return result(false, [], "INCOMPLETE_ORDER");
  }

  const customer = await resolveCustomer(repository, "polar", {
    providerCustomerId,
    email: text(data.customer?.email, data.customer_email, data.user?.email),
  });
  if (!customer) return result(false, [], "CUSTOMER_UNRESOLVED");

  const currentPeriodEnd = isoDate(
    data.subscription?.current_period_end ?? data.current_period_end,
  );
  const lastEventAt = isoDate(data.created_at);
  const updated = await repository.updateSubscriptionStatus({
    provider: "polar",
    providerSubscriptionId,
    status: "active",
    currentPeriodEnd,
    lastEventAt,
  });
  if (!updated) {
    await repository.upsertSubscription({
      customerId: customer.id,
      provider: "polar",
      providerSubscriptionId,
      status: "active",
      priceId: text(data.product_id, data.product?.id) || null,
      currentPeriodEnd,
      lastEventAt,
    });
  }

  return result(true, ["customer", "subscription"]);
}

async function projectPolarBenefitGrant(repository, event, data) {
  const providerCustomerId = text(data.customer_id, data.customer?.id);
  const providerKeyId = text(data.id);
  const key = text(data.properties?.key, data.properties?.license_key);
  const revoked =
    event.type === "benefit_grant.revoked" ||
    Boolean(data.revoked_at) ||
    data.is_revoked === true;

  if (!providerCustomerId || !providerKeyId) {
    return result(false, [], "INCOMPLETE_BENEFIT_GRANT");
  }
  if (!key && !revoked) return result(false, [], "MISSING_LICENSE_KEY");

  const customer = await resolveCustomer(repository, "polar", {
    providerCustomerId,
    email: text(data.customer?.email, data.customer_email, data.user?.email),
  });
  if (!customer) return result(false, [], "CUSTOMER_UNRESOLVED");

  // Only a prefix is stored: the full key is a bearer token.
  await repository.upsertLicenseKey({
    customerId: customer.id,
    provider: "polar",
    providerKeyId,
    keyPrefix: key ? key.slice(0, KEY_PREFIX_LENGTH) : null,
    status: revoked ? "revoked" : "granted",
    revokedAt: revoked ? isoDate(data.revoked_at) || new Date().toISOString() : null,
  });

  return result(true, ["customer", "license_key"]);
}

export async function projectPolarEvent({ repository, event }) {
  const type = event?.type;
  const data = event?.data;
  if (!type || !data || typeof data !== "object") {
    return result(false, [], "EMPTY_EVENT");
  }

  if (type.startsWith("subscription.")) {
    return projectPolarSubscription(repository, data);
  }
  if (type === "order.paid") {
    return projectPolarOrder(repository, data);
  }
  if (type.startsWith("benefit_grant.")) {
    return projectPolarBenefitGrant(repository, event, data);
  }
  return result(false, [], "EVENT_NOT_PROJECTED");
}
