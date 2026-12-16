import test from "node:test";
import assert from "node:assert/strict";
import { proPriceView } from "../lib/billing/display.js";

const messages = Object.freeze({ perMonth: "/ mois", perYear: "par an" });

test("manual-only pricing leads with the annual price", () => {
  const view = proPriceView({
    manualOnly: true,
    monthlyFormatted: "9,99 €",
    yearlyFormatted: "99,00 €",
    messages,
  });
  assert.deepEqual(view, {
    amount: "99,00 €",
    period: "par an",
    secondaryAmount: "9,99 €",
    secondaryPeriod: "/ mois",
  });
});

test("manual-only pricing omits the secondary line without a monthly price", () => {
  const view = proPriceView({
    manualOnly: true,
    monthlyFormatted: "",
    yearlyFormatted: "99,00 €",
    messages,
  });
  assert.deepEqual(view, {
    amount: "99,00 €",
    period: "par an",
    secondaryAmount: "",
    secondaryPeriod: "",
  });
});

test("online pricing leads with monthly and shows annual only when offered", () => {
  const both = proPriceView({
    monthlyFormatted: "9,99 €",
    yearlyFormatted: "99,00 €",
    showYearlySecondary: true,
    messages,
  });
  assert.deepEqual(both, {
    amount: "9,99 €",
    period: "/ mois",
    secondaryAmount: "99,00 €",
    secondaryPeriod: "par an",
  });

  const monthlyOnly = proPriceView({
    monthlyFormatted: "9,99 €",
    yearlyFormatted: "99,00 €",
    showYearlySecondary: false,
    messages,
  });
  assert.deepEqual(monthlyOnly, {
    amount: "9,99 €",
    period: "/ mois",
    secondaryAmount: "",
    secondaryPeriod: "",
  });
});

test("yearly-only and empty pricing stay coherent", () => {
  assert.deepEqual(proPriceView({ yearlyFormatted: "99,00 €", messages }), {
    amount: "99,00 €",
    period: "par an",
    secondaryAmount: "",
    secondaryPeriod: "",
  });
  assert.deepEqual(proPriceView({ messages }), {
    amount: "",
    period: "/ mois",
    secondaryAmount: "",
    secondaryPeriod: "",
  });
});
