import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { getEmailConfig } from "../lib/email/config.js";
import {
  EMAIL_LOCALES,
  EMAIL_TEMPLATES,
  renderEmail,
} from "../lib/email/messages.js";
import {
  buildPolarNotification,
  buildStripeNotification,
  notifyPolarEvent,
  notifyStripeEvent,
  sendEmail,
} from "../lib/email/notifications.js";

const originalFetch = globalThis.fetch;

const emailConfig = {
  configured: true,
  url: "https://email.test/hook",
  token: "secret",
  from: "DAHKA IA <no-reply@dahka.test>",
  replyTo: "sales@dahka.test",
};

const billingConfig = {
  siteUrl: "https://dahka.test",
  salesEmail: "sales@dahka.test",
  graceDays: 3,
  secretKey: "sk_test_123",
};

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("email configuration is fail-closed", () => {
  assert.equal(getEmailConfig({}).configured, false);
  assert.equal(
    getEmailConfig({
      EMAILS_ENABLED: "true",
      EMAIL_WEBHOOK_URL: "http://evil.test/hook",
      EMAIL_FROM: "a@b.test",
    }).configured,
    false,
  );
  assert.equal(
    getEmailConfig({
      EMAILS_ENABLED: "true",
      EMAIL_WEBHOOK_URL: "https://email.test/hook",
      EMAIL_FROM: "",
    }).configured,
    false,
  );
  assert.equal(
    getEmailConfig({
      EMAILS_ENABLED: "true",
      EMAIL_WEBHOOK_URL: "https://email.test/hook",
      EMAIL_FROM: "DAHKA <no-reply@dahka.test>",
    }).configured,
    true,
  );
  assert.equal(
    getEmailConfig({
      EMAILS_ENABLED: "true",
      EMAIL_WEBHOOK_URL: "http://localhost:3000/hook",
      EMAIL_FROM: "DAHKA <no-reply@dahka.test>",
    }).configured,
    true,
  );
});

test("every template exists in every email locale", () => {
  for (const locale of EMAIL_LOCALES) {
    for (const template of EMAIL_TEMPLATES) {
      const rendered = renderEmail({
        template,
        locale,
        data: {
          pricingUrl: "https://dahka.test/pricing",
          salesEmail: "sales@dahka.test",
          graceDays: 3,
          trialEnd: "1 janvier 2027",
        },
      });
      assert.ok(rendered, `${locale}.${template}`);
      assert.ok(rendered.subject.length > 10, `${locale}.${template}.subject`);
      assert.ok(rendered.text.includes("https://dahka.test/pricing"));
    }
  }
});

test("email templates interpolate runtime values and localize fallbacks", () => {
  const fr = renderEmail({
    template: "payment_failed",
    locale: "fr",
    data: { graceDays: 3, nextAttempt: "", pricingUrl: "https://dahka.test/pricing" },
  });
  assert.match(fr.text, /3 jours/);
  assert.match(fr.text, /non planifié/);

  const en = renderEmail({
    template: "payment_failed",
    locale: "en",
    data: { graceDays: 3, nextAttempt: "", pricingUrl: "https://dahka.test/pricing" },
  });
  assert.match(en.text, /3 days/);
  assert.match(en.text, /not scheduled/);

  const ar = renderEmail({
    template: "trial_ending",
    locale: "ar",
    data: { trialEnd: "1 يناير 2027", pricingUrl: "https://dahka.test/pricing" },
  });
  assert.match(ar.text, /1 يناير 2027/);

  assert.equal(renderEmail({ template: "unknown", locale: "fr" }), null);
  assert.equal(
    renderEmail({ template: "welcome", locale: "de", data: {} }).locale,
    "fr",
  );
});

test("Stripe checkout and dunning events build localized emails", async () => {
  const checkout = await buildStripeNotification({
    event: {
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_1",
          customer_details: { email: "client@example.com" },
          metadata: { locale: "en", plan: "pro", interval: "yearly", currency: "usd" },
        },
      },
    },
    mapped: {
      action: "checkout_completed",
      plan: "pro",
      interval: "yearly",
      currency: "usd",
    },
    billingConfig,
    emailConfig,
    env: {},
  });
  assert.equal(checkout.to, "client@example.com");
  assert.equal(checkout.template, "welcome");
  assert.equal(checkout.locale, "en");
  assert.match(checkout.subject, /Pro access is active/);
  assert.equal(checkout.metadata.interval, "yearly");

  const failed = await buildStripeNotification({
    event: {
      type: "invoice.payment_failed",
      data: { object: { customer_email: "pay@example.com", metadata: { locale: "fr" } } },
    },
    mapped: {
      action: "payment_failed",
      email: "pay@example.com",
      nextPaymentAttempt: 1790000000,
    },
    billingConfig,
    emailConfig,
    env: {},
  });
  assert.equal(failed.template, "payment_failed");
  assert.match(failed.text, /3 jours/);
  assert.match(failed.text, /Prochain essai :/);
});

test("an unpaid checkout session does not send a welcome email", async () => {
  const payload = await buildStripeNotification({
    event: {
      type: "checkout.session.completed",
      data: {
        object: {
          customer_details: { email: "client@example.com" },
          payment_status: "unpaid",
          metadata: { plan: "pro", interval: "monthly", currency: "eur" },
        },
      },
    },
    mapped: { action: "checkout_completed", plan: "pro" },
    billingConfig,
    emailConfig,
    env: {},
  });
  assert.equal(payload, null);
});

test("Stripe trial reminders resolve the customer email when the event omits it", async () => {
  let requested = "";
  globalThis.fetch = async (url) => {
    requested = String(url);
    return Response.json({ id: "cus_1", email: "trial@example.com" });
  };

  const payload = await buildStripeNotification({
    event: {
      type: "customer.subscription.trial_will_end",
      data: { object: { id: "sub_1", customer: "cus_1", metadata: { locale: "fr" } } },
    },
    mapped: {
      action: "trial_will_end",
      customerId: "cus_1",
      trialEnd: Date.now() + 86400000,
    },
    billingConfig,
    emailConfig,
    env: {},
  });

  assert.match(requested, /\/v1\/customers\/cus_1$/);
  assert.equal(payload.to, "trial@example.com");
  assert.equal(payload.template, "trial_ending");
});

test("Stripe winback is skipped when no recipient can be resolved", async () => {
  globalThis.fetch = async () => Response.json({ id: "cus_2" });
  const payload = await buildStripeNotification({
    event: {
      type: "customer.subscription.deleted",
      data: { object: { id: "sub_2", customer: "cus_2" } },
    },
    mapped: { action: "subscription_deleted", customerId: "cus_2" },
    billingConfig,
    emailConfig,
    env: {},
  });
  assert.equal(payload, null);
});

test("Polar order, dunning and cancellation events build emails", () => {
  const order = buildPolarNotification({
    event: {
      type: "order.paid",
      data: {
        customer: { email: "polar@example.com" },
        metadata: { locale: "en" },
      },
    },
    billingConfig,
    emailConfig,
    env: {},
  });
  assert.equal(order.to, "polar@example.com");
  assert.equal(order.template, "welcome");
  assert.equal(order.locale, "en");

  const failed = buildPolarNotification({
    event: {
      type: "subscription.past_due",
      data: { customer: { email: "polar@example.com" } },
    },
    billingConfig,
    emailConfig,
    env: {},
  });
  assert.equal(failed.template, "payment_failed");

  assert.equal(
    buildPolarNotification({
      event: {
        type: "subscription.canceled",
        data: { customer: { email: "polar@example.com" } },
      },
      billingConfig,
      emailConfig,
      env: {},
    }),
    null,
  );

  const revoked = buildPolarNotification({
    event: {
      type: "subscription.revoked",
      data: { customer: { email: "polar@example.com" } },
    },
    billingConfig,
    emailConfig,
    env: {},
  });
  assert.equal(revoked.template, "winback");

  assert.equal(
    buildPolarNotification({
      event: {
        type: "order.paid",
        data: {
          customer: { email: "polar@example.com" },
          billing_reason: "subscription_cycle",
        },
      },
      billingConfig,
      emailConfig,
      env: {},
    }),
    null,
  );

  assert.equal(
    buildPolarNotification({
      event: { type: "order.paid", data: {} },
      billingConfig,
      emailConfig,
      env: {},
    }),
    null,
  );
});

test("email delivery is best effort and never throws", async () => {
  const unconfigured = await sendEmail({
    payload: { to: "client@example.com" },
    config: { configured: false },
  });
  assert.equal(unconfigured.status, "skipped");

  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url: String(url), init };
    return Response.json({ ok: true });
  };
  const sent = await sendEmail({
    payload: { to: "client@example.com" },
    config: emailConfig,
  });
  assert.equal(sent.status, "sent");
  assert.equal(captured.url, emailConfig.url);
  assert.equal(captured.init.headers.authorization, "Bearer secret");

  globalThis.fetch = async () => new Response("nope", { status: 500 });
  const failed = await sendEmail({
    payload: { to: "client@example.com" },
    config: emailConfig,
  });
  assert.equal(failed.status, "failed");

  globalThis.fetch = async () => {
    throw new Error("network down");
  };
  const unreachable = await sendEmail({
    payload: { to: "client@example.com" },
    config: emailConfig,
  });
  assert.equal(unreachable.status, "failed");
});

test("notify helpers skip silently until configured and send when enabled", async () => {
  const skipped = await notifyStripeEvent({
    event: { type: "checkout.session.completed", data: { object: {} } },
    mapped: { action: "checkout_completed" },
    emailConfig: { configured: false },
  });
  assert.equal(skipped.status, "skipped");

  let captured;
  globalThis.fetch = async (url, init) => {
    captured = JSON.parse(init.body);
    return Response.json({ ok: true });
  };

  const stripe = await notifyStripeEvent({
    event: {
      type: "checkout.session.completed",
      data: {
        object: {
          customer_details: { email: "client@example.com" },
          metadata: { locale: "fr" },
        },
      },
    },
    mapped: { action: "checkout_completed", plan: "pro" },
    billingConfig,
    emailConfig,
    env: {},
  });
  assert.equal(stripe.status, "sent");
  assert.equal(captured.to, "client@example.com");
  assert.equal(captured.template, "welcome");

  const polar = await notifyPolarEvent({
    event: {
      type: "order.paid",
      data: { customer: { email: "polar@example.com" } },
    },
    billingConfig,
    emailConfig,
    env: {},
  });
  assert.equal(polar.status, "sent");
  assert.equal(captured.to, "polar@example.com");
});
