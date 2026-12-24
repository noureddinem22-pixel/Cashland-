export const SERVICE_CURRENCY = "eur";

const REFERENCE_PRICES = Object.freeze({
  diagnostic: Object.freeze({ EUR: 4900, USD: 5300, DZD: 700000 }),
  "commerce-guardian": Object.freeze({ EUR: 14900, USD: 16100, DZD: 2100000 }),
  automation: Object.freeze({ EUR: 14900, USD: 16100, DZD: 2100000 }),
  website: Object.freeze({ EUR: 49000, USD: 52900, DZD: 6900000 }),
  maintenance: Object.freeze({ EUR: 4900, USD: 5300, DZD: 700000 }),
});

export const SERVICE_COMPLIANCE = Object.freeze({
  jurisdiction: "EU/France",
  vat: "TVA applicable ou franchise selon le statut légal et la situation du client.",
  invoicing: "Facturation hors checkout automatique, par devis validé, tant que le paiement en ligne n'est pas activé.",
  dzd: "Aucune promesse d'encaissement local en DZD sans prestataire de paiement configuré.",
});

export const SERVICE_OFFERS = Object.freeze([
  { id: "diagnostic", amount: 4900, cadence: "one-off", referencePrices: REFERENCE_PRICES.diagnostic, compliance: SERVICE_COMPLIANCE },
  {
    id: "commerce-guardian",
    amount: 14900,
    cadence: "one-off",
    trialSkuCount: 5,
    maxSkuCount: 50,
    referencePrices: REFERENCE_PRICES["commerce-guardian"],
    compliance: SERVICE_COMPLIANCE,
  },
  { id: "automation", amount: 14900, cadence: "one-off", referencePrices: REFERENCE_PRICES.automation, compliance: SERVICE_COMPLIANCE },
  { id: "website", amount: 49000, cadence: "one-off", referencePrices: REFERENCE_PRICES.website, compliance: SERVICE_COMPLIANCE },
  { id: "maintenance", amount: 4900, cadence: "monthly", referencePrices: REFERENCE_PRICES.maintenance, compliance: SERVICE_COMPLIANCE },
]);

export const SERVICE_OFFER_IDS = Object.freeze(SERVICE_OFFERS.map((offer) => offer.id));
export const SERVICE_OFFER_ALIASES = Object.freeze({
  audit: "commerce-guardian",
  guardian: "commerce-guardian",
});

export function resolveServiceOfferId(id) {
  const normalized =
    typeof id === "string" ? id.trim().toLowerCase() : "";
  if (!normalized) return "";
  const resolved = SERVICE_OFFER_ALIASES[normalized] || normalized;
  return SERVICE_OFFER_IDS.includes(resolved) ? resolved : "";
}

export function getServiceOffer(id) {
  const resolved = resolveServiceOfferId(id);
  return SERVICE_OFFERS.find((offer) => offer.id === resolved) || null;
}
