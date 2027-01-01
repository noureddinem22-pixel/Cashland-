import test from "node:test";
import assert from "node:assert/strict";
import {
  ACQUISITION_STATE,
  buildAcquisitionView,
  FUNNEL_STEPS,
} from "../lib/revenue/acquisition.js";

const measuredFunnel = (counts, days = 30) => ({
  measured: true,
  days,
  source: "dahka_analytics.events",
  rows: Object.entries(counts).map(([name, count]) => ({ day: "2027-01-01", name, count })),
});

test("an unreadable funnel publishes no count, no rate and no revenue per visit", () => {
  const view = buildAcquisitionView({
    funnel: { measured: false, reason: "ANALYTICS_STORE_UNAVAILABLE" },
    measured: { state: "empty", currencies: [] },
  });

  assert.equal(view.state, ACQUISITION_STATE.UNMEASURED);
  assert.equal(view.reason, "ANALYTICS_STORE_UNAVAILABLE");
  for (const step of view.steps) assert.equal(step.count, null, step.id);
  for (const conversion of view.conversions) {
    assert.equal(conversion.rate, null);
    assert.equal(conversion.reason, ACQUISITION_STATE.UNMEASURED);
  }
  assert.equal(view.revenue.revenuePerLandingViewMinor, null);
  assert.equal(view.revenue.revenuePerLandingViewReason, ACQUISITION_STATE.UNMEASURED);
});

test("a missing funnel argument is unmeasured, never zero", () => {
  const view = buildAcquisitionView({ measured: null });
  assert.equal(view.state, ACQUISITION_STATE.UNMEASURED);
  assert.equal(view.steps.length, FUNNEL_STEPS.length);
  assert.equal(view.steps[0].count, null);
});

test("a measured funnel sums the daily rows per step", () => {
  const view = buildAcquisitionView({
    funnel: {
      measured: true,
      days: 7,
      rows: [
        { day: "2027-01-01", name: "landing_view", count: 120 },
        { day: "2027-01-02", name: "landing_view", count: 80 },
        { day: "2027-01-02", name: "pricing_view", count: 50 },
        { day: "2027-01-02", name: "license_activated", count: 2 },
      ],
    },
    measured: { state: "empty", currencies: [] },
  });

  assert.equal(view.state, ACQUISITION_STATE.MEASURED);
  assert.equal(view.windowDays, 7);
  const counts = Object.fromEntries(view.steps.map((step) => [step.id, step.count]));
  assert.equal(counts.landing_view, 200);
  assert.equal(counts.pricing_view, 50);
  assert.equal(counts.order_intent, 0);
  assert.equal(view.postPurchase[0].count, 2);
});

test("a rate only exists when both counts are real and the denominator is not zero", () => {
  const view = buildAcquisitionView({
    funnel: measuredFunnel({ landing_view: 200, pricing_view: 50, order_intent: 10 }),
    measured: { state: "empty", currencies: [] },
  });

  const byPair = Object.fromEntries(view.conversions.map((row) => [`${row.from}>${row.to}`, row]));
  assert.equal(byPair["landing_view>pricing_view"].rate, 0.25);
  assert.equal(byPair["pricing_view>order_intent"].rate, 0.2);
  // 10 intents, 0 checkout started: a real 0, not a missing value.
  assert.equal(byPair["order_intent>checkout_started"].rate, 0);
  // 0 checkout started, 0 success: no denominator, so no rate.
  assert.equal(byPair["checkout_started>checkout_success"].rate, null);
  assert.equal(byPair["checkout_started>checkout_success"].reason, "NO_VOLUME");
});

test("revenue per landing view needs one currency and a measured ledger", () => {
  const funnel = measuredFunnel({ landing_view: 200 });

  const single = buildAcquisitionView({
    funnel,
    measured: { state: "measured", currencies: [{ currency: "eur", netMinor: 2400 }] },
  });
  assert.equal(single.revenue.revenuePerLandingViewMinor, 12);
  assert.equal(single.revenue.revenuePerLandingViewCurrency, "eur");

  const two = buildAcquisitionView({
    funnel,
    measured: {
      state: "measured",
      currencies: [
        { currency: "eur", netMinor: 2400 },
        { currency: "usd", netMinor: 900 },
      ],
    },
  });
  assert.equal(two.revenue.revenuePerLandingViewMinor, null);
  assert.equal(two.revenue.revenuePerLandingViewReason, "MULTI_CURRENCY");

  const unreadLedger = buildAcquisitionView({
    funnel,
    measured: { state: "unmeasured", currencies: [] },
  });
  assert.equal(unreadLedger.revenue.revenuePerLandingViewMinor, null);
  assert.equal(unreadLedger.revenue.revenuePerLandingViewReason, "unmeasured");

  const noTraffic = buildAcquisitionView({
    funnel: measuredFunnel({ pricing_view: 4 }),
    measured: { state: "measured", currencies: [{ currency: "eur", netMinor: 2400 }] },
  });
  assert.equal(noTraffic.revenue.revenuePerLandingViewMinor, null);
  assert.equal(noTraffic.revenue.revenuePerLandingViewReason, "NO_VOLUME");
});

test("the limits are published with the numbers", () => {
  const view = buildAcquisitionView({ funnel: measuredFunnel({ landing_view: 1 }) });
  assert.deepEqual(view.notes, [
    "events-not-people",
    "revenue-not-attributed-to-a-visit",
    "no-currency-conversion",
  ]);
});

test("garbage rows never become counts", () => {
  const view = buildAcquisitionView({
    funnel: {
      measured: true,
      rows: [
        { name: "landing_view", count: -5 },
        { name: "pricing_view", count: "nope" },
        { name: "", count: 3 },
        { name: "order_intent", count: 4 },
      ],
    },
  });
  const counts = Object.fromEntries(view.steps.map((step) => [step.id, step.count]));
  assert.equal(counts.landing_view, 0);
  assert.equal(counts.pricing_view, 0);
  assert.equal(counts.order_intent, 4);
});
