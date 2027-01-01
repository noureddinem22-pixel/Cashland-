// Three calculators that answer a question a seller asks before spending money.
// All money values below are integer minor units, all percentages are points
// (20 = 20 %). No calculator converts a currency and none guesses a tax rule.

const prixDeVente = {
  id: "prix-de-vente",
  defaultCurrency: "EUR",
  fields: [
    { key: "cost", type: "money", default: 12, min: 0 },
    { key: "shipping", type: "money", default: 3, min: 0 },
    { key: "feePct", type: "percent", default: 3, min: 0, max: 80 },
    { key: "vatPct", type: "percent", default: 20, min: 0, max: 40 },
    { key: "marginPct", type: "percent", default: 25, min: 0, max: 95 },
  ],
  outputs: [
    { key: "priceTtc", type: "money" },
    { key: "priceHt", type: "money" },
    { key: "vatAmount", type: "money" },
    { key: "feesAmount", type: "money" },
    { key: "netMargin", type: "money" },
    { key: "breakevenTtc", type: "money" },
    { key: "markupPct", type: "percent" },
    { key: "marginOnPricePct", type: "percent" },
  ],
  compute({ cost, shipping, feePct, vatPct, marginPct }) {
    const totalCost = cost + shipping;
    const vat = vatPct / 100;
    const margin = marginPct / 100;
    const fee = feePct / 100;
    const flags = [];

    // A net margin of `margin` on the VAT-excluded price P/(1+vat) has to pay the
    // platform fee (on the gross price) and the landed cost:
    //   P/(1+vat) * (1 - margin) = fee * P + totalCost
    // so the price only exists when (1-margin)/(1+vat) > fee.
    const denominator = (1 - margin) / (1 + vat) - fee;
    const breakevenDenominator = 1 / (1 + vat) - fee;
    if (breakevenDenominator <= 0) flags.push("FEES_ABOVE_REVENUE");
    if (denominator <= 0) flags.push("UNIT_ECONOMICS_IMPOSSIBLE");

    const priceTtc = denominator > 0 ? totalCost / denominator : null;
    const breakevenTtc =
      breakevenDenominator > 0 ? totalCost / breakevenDenominator : null;
    if (priceTtc === null) {
      return { outputs: { priceTtc: null, breakevenTtc }, flags };
    }

    const priceHt = priceTtc / (1 + vat);
    const fees = fee * priceTtc;
    const netMargin = priceHt - fees - totalCost;
    return {
      outputs: {
        priceTtc,
        priceHt,
        vatAmount: priceTtc - priceHt,
        feesAmount: fees,
        netMargin,
        breakevenTtc,
        markupPct: totalCost > 0 ? (netMargin / totalCost) * 100 : null,
        marginOnPricePct: priceHt > 0 ? (netMargin / priceHt) * 100 : null,
      },
      flags,
    };
  },
};

const cod = {
  id: "cod",
  defaultCurrency: "DZD",
  fields: [
    { key: "price", type: "money", default: 4900, min: 0 },
    { key: "confPct", type: "percent", default: 65, min: 0, max: 100 },
    { key: "productCost", type: "money", default: 1500, min: 0 },
    { key: "shipCost", type: "money", default: 600, min: 0 },
    { key: "returnCost", type: "money", default: 400, min: 0 },
    { key: "feePct", type: "percent", default: 2, min: 0, max: 30 },
  ],
  outputs: [
    { key: "profitPerShipped", type: "money" },
    { key: "profitPerDelivered", type: "money" },
    { key: "revenuePer100", type: "money" },
    { key: "costPer100", type: "money" },
    { key: "profitPer100", type: "money" },
    { key: "breakevenConfPct", type: "percent" },
  ],
  compute({ price, confPct, productCost, shipCost, returnCost, feePct }) {
    const confirmed = confPct / 100;
    const collected = price * (1 - feePct / 100);
    const flags = [];

    const perShippedCost = productCost + shipCost;
    const profitPerShipped =
      confirmed * collected - perShippedCost - (1 - confirmed) * returnCost;
    const revenuePer100 = 100 * confirmed * collected;
    const costPer100 = 100 * (perShippedCost + (1 - confirmed) * returnCost);

    // Break-even confirmation rate, where a parcel shipped earns nothing:
    //   c*(collected + returnCost) = productCost + shipCost + returnCost
    const denominator = collected + returnCost;
    let restockedBreakeven = null;
    if (denominator > 0) restockedBreakeven = (perShippedCost + returnCost) / denominator;
    else flags.push("NO_REVENUE");

    if (profitPerShipped < 0) flags.push("PROFIT_NEGATIVE");
    if (restockedBreakeven !== null && confirmed < restockedBreakeven) {
      flags.push("BELOW_BREAKEVEN_CONFIRMATION");
    }

    return {
      outputs: {
        profitPerShipped,
        profitPerDelivered: confirmed > 0 ? profitPerShipped / confirmed : null,
        revenuePer100,
        costPer100,
        profitPer100: revenuePer100 - costPer100,
        breakevenConfPct: restockedBreakeven === null ? null : restockedBreakeven * 100,
      },
      flags,
    };
  },
};

const commissionAffiliation = {
  id: "commission-affiliation",
  defaultCurrency: "EUR",
  fields: [
    { key: "price", type: "money", default: 49, min: 0 },
    { key: "commissionPct", type: "percent", default: 8, min: 0, max: 100 },
    { key: "conversionPct", type: "percent", default: 1.5, min: 0, max: 100 },
    { key: "clicks", type: "integer", default: 1000, min: 0 },
    { key: "refundPct", type: "percent", default: 5, min: 0, max: 100 },
    { key: "target", type: "money", default: 1000, min: 0 },
  ],
  outputs: [
    { key: "commissionPerSale", type: "money" },
    { key: "netPerSale", type: "money" },
    { key: "sales", type: "decimal" },
    { key: "revenue", type: "money" },
    { key: "epc", type: "moneyFine" },
    { key: "salesForTarget", type: "decimal" },
    { key: "clicksForTarget", type: "integer" },
  ],
  compute({ price, commissionPct, conversionPct, clicks, refundPct, target }) {
    const commissionPerSale = price * (commissionPct / 100);
    const netPerSale = commissionPerSale * (1 - refundPct / 100);
    const sales = clicks * (conversionPct / 100);
    const revenue = sales * netPerSale;
    const flags = [];

    if (commissionPerSale <= 0) flags.push("NO_COMMISSION");
    const salesForTarget = netPerSale > 0 ? target / netPerSale : null;
    if (salesForTarget === null) flags.push("TARGET_UNREACHABLE");
    const clicksForTarget =
      salesForTarget === null || conversionPct <= 0
        ? null
        : Math.ceil(salesForTarget / (conversionPct / 100));

    return {
      outputs: {
        commissionPerSale,
        netPerSale,
        sales,
        revenue,
        // Stored in hundredths of a minor unit: an EPC of 0,0049 € is real and
        // must not be rounded to zero.
        epc: clicks > 0 ? (revenue / clicks) * 100 : null,
        salesForTarget,
        clicksForTarget,
      },
      flags,
    };
  },
};


const objectifCa = {
  id: "objectif-ca",
  defaultCurrency: "EUR",
  fields: [
    { key: "target", type: "money", default: 10000, min: 0 },
    { key: "price", type: "money", default: 49, min: 0 },
    { key: "marginPct", type: "percent", default: 30, min: 0, max: 100 },
    { key: "conversionPct", type: "percent", default: 1.5, min: 0, max: 100 },
    { key: "cpc", type: "money", default: 0.4, min: 0 },
  ],
  outputs: [
    { key: "salesPerMonth", type: "decimal" },
    { key: "salesPerDay", type: "decimal" },
    { key: "visitorsPerMonth", type: "integer" },
    { key: "visitorsPerDay", type: "integer" },
    { key: "netMarginPerMonth", type: "money" },
    { key: "adSpendPerMonth", type: "money" },
    { key: "maxCpc", type: "moneyFine" },
    { key: "maxCac", type: "money" },
  ],
  compute({ target, price, marginPct, conversionPct, cpc }) {
    const flags = [];
    if (price <= 0 || conversionPct <= 0) {
      flags.push("TARGET_UNREACHABLE");
      return { outputs: {}, flags };
    }
    const salesPerMonth = target / price;
    const visitors = salesPerMonth / (conversionPct / 100);
    const netMarginPerMonth = target * (marginPct / 100);
    // The CPC that consumes the whole margin: above it, the goal costs money.
    const maxCpc = visitors > 0 ? netMarginPerMonth / visitors : null;
    if (maxCpc !== null && cpc > maxCpc) flags.push("CPC_ABOVE_MARGIN");
    return {
      outputs: {
        salesPerMonth,
        salesPerDay: salesPerMonth / 30,
        visitorsPerMonth: Math.ceil(visitors),
        visitorsPerDay: Math.ceil(visitors / 30),
        netMarginPerMonth,
        adSpendPerMonth: visitors * cpc,
        // Stored in hundredths of a minor unit so a 0,0049 € ceiling stays readable.
        maxCpc: maxCpc === null ? null : maxCpc * 100,
        maxCac: netMarginPerMonth / Math.max(salesPerMonth, 1),
      },
      flags,
    };
  },
};

const cacLtv = {
  id: "cac-ltv",
  defaultCurrency: "EUR",
  fields: [
    { key: "aov", type: "money", default: 49, min: 0 },
    { key: "marginPct", type: "percent", default: 30, min: 0, max: 100 },
    { key: "ordersPerCustomer", type: "decimal", default: 2, min: 0, max: 1000 },
    { key: "cac", type: "money", default: 12, min: 0 },
  ],
  outputs: [
    { key: "ltv", type: "money" },
    { key: "ratio", type: "decimal" },
    { key: "paybackOrders", type: "integer" },
    { key: "maxCac", type: "money" },
    { key: "profitFirstOrder", type: "money" },
  ],
  compute({ aov, marginPct, ordersPerCustomer, cac }) {
    const perOrderMargin = aov * (marginPct / 100);
    const ltv = perOrderMargin * ordersPerCustomer;
    const flags = [];
    // 3:1 is the usual planning rule, not a law: the tool reports the ratio and
    // lets the reader judge.
    const ratio = cac > 0 ? ltv / cac : null;
    if (ratio !== null && ratio < 1) flags.push("CAC_ABOVE_LTV");
    else if (ratio !== null && ratio < 3) flags.push("LTV_RATIO_THIN");
    if (perOrderMargin <= 0) flags.push("NO_MARGIN");
    return {
      outputs: {
        ltv,
        ratio,
        paybackOrders:
          perOrderMargin > 0 ? Math.ceil(cac / perOrderMargin) : null,
        maxCac: ltv / 3,
        profitFirstOrder: perOrderMargin - cac,
      },
      flags,
    };
  },
};

export const CALC_SPECS = Object.freeze([
  prixDeVente,
  cod,
  commissionAffiliation,
  objectifCa,
  cacLtv,
]);

export function getCalcSpec(id) {
  return CALC_SPECS.find((spec) => spec.id === id) || null;
}

export function listCalcSpecs() {
  return CALC_SPECS.map((spec) => ({ id: spec.id, fields: spec.fields, outputs: spec.outputs }));
}
