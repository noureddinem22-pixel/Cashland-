import test from "node:test";
import assert from "node:assert/strict";
import {
  createCheckoutSession,
  createPortalSession,
  encodeParams,
  retrieveCheckoutSession,
  retrieveSubscription,
  StripeError,
  subscriptionPeriodEnd,
} from "../lib/billing/stripe.js";

test("encodes nested params for Stripe", () => {
  const params = encodeParams({
    mode: "subscription",
    line_items: [{ price: "price_1", quantity: 1 }],
    automatic_tax: { enabled: true },
  });
  assert.equal(params.get("mode"), "subscription");
  assert.equal(params.get("line_items[0][price]"), "price_1");
  assert.equal(params.get("line_items[0][quantity]"), "1");
  assert.equal(params.get("automatic_tax[enabled]"), "true");
});

test("creates a subscription checkout session", async (t) => {
  const original = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url: String(url), init };
    return Response.json({
      id: "cs_1",
      url: "https://checkout.stripe.test/cs_1",
    });
  };
  t.after(() => {
    globalThis.fetch = original;
  });

  const session = await createCheckoutSession({
    secretKey: "sk_test",
    priceId: "price_m",
    interval: "monthly",
    siteUrl: "https://dahka.test",
    automaticTax: true,
  });

  assert.equal(session.url, "https://checkout.stripe.test/cs_1");
  assert.equal(captured.url, "https://api.stripe.com/v1/checkout/sessions");
  assert.equal(captured.init.method, "POST");
  assert.match(captured.init.headers.authorization, /Bearer sk_test/);

  const body = new URLSearchParams(captured.init.body);
  assert.equal(body.get("mode"), "subscription");
  assert.equal(body.get("line_items[0][price]"), "price_m");
  assert.equal(body.get("automatic_tax[enabled]"), "true");
  assert.equal(body.get("metadata[interval]"), "monthly");
  assert.match(
    body.get("success_url"),
    /\/api\/billing\/return\?session_id=\{CHECKOUT_SESSION_ID\}/
  );
});

test("maps Stripe errors to StripeError", async (t) => {
  const original = globalThis.fetch;
  globalThis.fetch = async () =>
    Response.json(
      {
        error: {
          message: "No such price",
          type: "invalid_request_error",
          code: "resource_missing",
        },
      },
      { status: 400 }
    );
  t.after(() => {
    globalThis.fetch = original;
  });

  await assert.rejects(
    () =>
      retrieveSubscription({ secretKey: "sk_test", subscriptionId: "sub_x" }),
    (error) => {
      assert.ok(error instanceof StripeError);
      assert.equal(error.status, 400);
      assert.equal(error.code, "resource_missing");
      return true;
    }
  );
});

test("expands the subscription when retrieving a checkout session", async (t) => {
  const original = globalThis.fetch;
  let requestedUrl;
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return Response.json({ id: "cs_1", status: "complete" });
  };
  t.after(() => {
    globalThis.fetch = original;
  });

  await retrieveCheckoutSession({ secretKey: "sk_test", sessionId: "cs_1" });
  assert.match(
    requestedUrl,
    /\/v1\/checkout\/sessions\/cs_1\?expand\[\]=subscription$/
  );
});

test("reads the period end from either Stripe shape", () => {
  assert.equal(subscriptionPeriodEnd({ current_period_end: 100 }), 100000);
  assert.equal(
    subscriptionPeriodEnd({ items: { data: [{ current_period_end: 200 }] } }),
    200000
  );
  assert.equal(subscriptionPeriodEnd({}), 0);
});

test("creates a billing portal session", async (t) => {
  const original = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url: String(url), init };
    return Response.json({
      id: "bps_1",
      url: "https://billing.stripe.test/bps_1",
    });
  };
  t.after(() => {
    globalThis.fetch = original;
  });

  const session = await createPortalSession({
    secretKey: "sk_test",
    customerId: "cus_1",
    returnUrl: "https://dahka.test/pricing",
  });
  assert.equal(session.url, "https://billing.stripe.test/bps_1");
  assert.equal(captured.url, "https://api.stripe.com/v1/billing_portal/sessions");
  const body = new URLSearchParams(captured.init.body);
  assert.equal(body.get("customer"), "cus_1");
  assert.equal(body.get("return_url"), "https://dahka.test/pricing");
});
