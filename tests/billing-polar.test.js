import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  checkoutCustomerId,
  checkoutSubscriptionId,
  createCheckoutSession,
  createPortalSession,
  isCheckoutPaid,
  PolarError,
  polarRequest,
  retrieveCheckoutSession,
  retrieveSubscription,
  subscriptionPeriodEnd,
  verifyWebhookSignature,
} from "../lib/billing/polar.js";

const originalFetch = globalThis.fetch;

function mockFetch(handler) {
  globalThis.fetch = handler;
  return () => {
    globalThis.fetch = originalFetch;
  };
}

test("creates a Polar checkout session with the versioned API", async () => {
  let captured;
  const restore = mockFetch(async (url, init) => {
    captured = { url: String(url), init };
    return Response.json({ id: "co_1", url: "https://polar.test/co_1" });
  });

  try {
    const session = await createCheckoutSession({
      token: "polar_oat_test",
      productId: "prod_monthly",
      siteUrl: "https://dahka.test",
      apiBase: "https://sandbox-api.polar.sh/",
    });

    assert.equal(session.url, "https://polar.test/co_1");
    assert.equal(captured.url, "https://sandbox-api.polar.sh/v1/checkouts/");
    assert.equal(captured.init.method, "POST");
    assert.equal(captured.init.headers.authorization, "Bearer polar_oat_test");
    assert.equal(captured.init.headers["polar-version"], "2026-10");

    const body = JSON.parse(captured.init.body);
    assert.deepEqual(body.products, ["prod_monthly"]);
    assert.equal(
      body.success_url,
      "https://dahka.test/api/billing/return?checkout_id={CHECKOUT_ID}"
    );
    assert.equal(body.return_url, "https://dahka.test/pricing");
  } finally {
    restore();
  }
});

test("retrieves a Polar checkout and subscription by id", async () => {
  const urls = [];
  const restore = mockFetch(async (url) => {
    urls.push(String(url));
    return Response.json({ id: "co_1", status: "succeeded" });
  });

  try {
    await retrieveCheckoutSession({
      token: "t",
      checkoutId: "co_1",
      apiBase: "https://api.polar.sh",
    });
    await retrieveSubscription({
      token: "t",
      subscriptionId: "sub_1",
      apiBase: "https://api.polar.sh",
    });
  } finally {
    restore();
  }

  assert.deepEqual(urls, [
    "https://api.polar.sh/v1/checkouts/co_1",
    "https://api.polar.sh/v1/subscriptions/sub_1",
  ]);
});

test("creates a customer portal session", async () => {
  let captured;
  const restore = mockFetch(async (url, init) => {
    captured = { url: String(url), init };
    return Response.json({
      customer_portal_url: "https://polar.test/portal",
      customer_id: "cus_1",
    });
  });

  try {
    const session = await createPortalSession({
      token: "t",
      customerId: "cus_1",
      returnUrl: "https://dahka.test/pricing",
      apiBase: "https://api.polar.sh",
    });
    assert.equal(session.customer_portal_url, "https://polar.test/portal");
    assert.equal(captured.url, "https://api.polar.sh/v1/customer-sessions/");
    assert.deepEqual(JSON.parse(captured.init.body), {
      customer_id: "cus_1",
      return_url: "https://dahka.test/pricing",
    });
  } finally {
    restore();
  }
});

test("maps Polar failures to PolarError", async () => {
  const restore = mockFetch(async () =>
    Response.json({ detail: "Not found" }, { status: 404 })
  );

  try {
    await assert.rejects(
      () => polarRequest({ path: "/v1/checkouts/x", token: "t" }),
      (error) => {
        assert.ok(error instanceof PolarError);
        assert.equal(error.status, 404);
        assert.equal(error.message, "Not found");
        return true;
      }
    );
  } finally {
    restore();
  }
});

test("parses Polar subscription period end", () => {
  const end = "2027-01-01T00:00:00.000000Z";
  assert.equal(subscriptionPeriodEnd({ current_period_end: end }), Date.parse(end));
  assert.equal(subscriptionPeriodEnd({ current_period_end: "nope" }), 0);
  assert.equal(subscriptionPeriodEnd(null), 0);
});

test("reads Polar checkout fields", () => {
  const checkout = {
    status: "succeeded",
    subscription_id: "sub_1",
    customer_id: "cus_1",
  };
  assert.equal(isCheckoutPaid(checkout), true);
  assert.equal(isCheckoutPaid({ status: "open" }), false);
  assert.equal(checkoutSubscriptionId(checkout), "sub_1");
  assert.equal(checkoutSubscriptionId({}), "");
  assert.equal(checkoutCustomerId(checkout), "cus_1");
  assert.equal(checkoutCustomerId({}), "");
});

function signWebhook(body, secret, { id = "msg_1", ts = Math.floor(Date.now() / 1000) } = {}) {
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const signature = createHmac("sha256", key)
    .update(`${id}.${ts}.${body}`)
    .digest("base64");
  return {
    "webhook-id": id,
    "webhook-timestamp": String(ts),
    "webhook-signature": `v1,${signature}`,
  };
}

const SECRET = `whsec_${Buffer.from("test-secret-value-1234").toString("base64")}`;

test("verifies a Standard Webhooks signature", () => {
  const body = JSON.stringify({ type: "order.paid" });
  const headers = signWebhook(body, SECRET);
  assert.equal(
    verifyWebhookSignature({ rawBody: body, headers, secret: SECRET }),
    true
  );
});

test("rejects a tampered payload", () => {
  const body = JSON.stringify({ type: "order.paid" });
  const headers = signWebhook(body, SECRET);
  assert.equal(
    verifyWebhookSignature({
      rawBody: `${body} `,
      headers,
      secret: SECRET,
    }),
    false
  );
});

test("rejects a stale webhook timestamp", () => {
  const body = "{}";
  const headers = signWebhook(
    body,
    SECRET,
    { ts: Math.floor(Date.now() / 1000) - 3600 }
  );
  assert.equal(
    verifyWebhookSignature({ rawBody: body, headers, secret: SECRET }),
    false
  );
});

test("rejects a malformed webhook secret", () => {
  const body = "{}";
  const headers = signWebhook(body, SECRET);
  assert.equal(
    verifyWebhookSignature({ rawBody: body, headers, secret: "short" }),
    false
  );
});
