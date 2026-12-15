export const SERVICE_CURRENCY = "eur";

export const SERVICE_OFFERS = Object.freeze([
  { id: "diagnostic", amount: 4900, cadence: "one-off" },
  { id: "automation", amount: 14900, cadence: "one-off" },
  { id: "website", amount: 49000, cadence: "one-off" },
  { id: "maintenance", amount: 4900, cadence: "monthly" },
]);

export const SERVICE_OFFER_IDS = Object.freeze(
  SERVICE_OFFERS.map((offer) => offer.id),
);

export function getServiceOffer(id) {
  return SERVICE_OFFERS.find((offer) => offer.id === id) || null;
}
