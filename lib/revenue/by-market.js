// Revenu mesuré par marché. Croise deux faits, jamais une intention :
//   * ce qu'un marché peut encaisser (les lignes du flux : checkout / manual),
//   * ce qu'il a réellement encaissé (la mesure du registre de facturation).
//
// Pur : aucun appel réseau, aucune écriture. Une vague peut contenir plusieurs
// devises (le Golfe en compte sept) : elle n'affiche donc jamais un total, mais
// la liste des devises qui encaissent, dans leur unité mineure exacte.

import { MARKET_WAVES } from "../billing/markets.js";
import { REVENUE_STATE } from "./measured.js";

function earningsByCurrency(measured) {
  const map = new Map();
  if (!measured || measured.state === REVENUE_STATE.UNMEASURED) return map;
  for (const row of measured.currencies ?? []) {
    map.set(String(row.currency).toLowerCase(), row);
  }
  return map;
}

function chargeableByCurrency(rows) {
  const map = new Map();
  for (const row of rows ?? []) {
    map.set(String(row.currency).toLowerCase(), row.status);
  }
  return map;
}

function marketEntry(code, { earnings, status }) {
  const earn = earnings.get(code) ?? null;
  return {
    currency: code,
    chargeable: status === "checkout" || status === "manual",
    status: status ?? null,
    paidMinor: earn?.paidMinor ?? 0,
    refundedMinor: earn?.refundedMinor ?? 0,
    netMinor: earn?.netMinor ?? 0,
    netLabel: earn?.netLabel ?? null,
    earning: Boolean(earn && earn.netMinor > 0),
  };
}

export function revenueByMarket(measured, { waves = MARKET_WAVES, rows = [] } = {}) {
  const state = measured?.state ?? REVENUE_STATE.UNMEASURED;
  const earnings = earningsByCurrency(measured);
  const statuses = chargeableByCurrency(rows);

  const mapped = new Set();
  const result = waves.map((wave) => {
    const currencies = wave.currencies.map((code) => {
      mapped.add(code);
      return marketEntry(code, { earnings, status: statuses.get(code) });
    });
    const earningCurrencies = currencies.filter((entry) => entry.earning);
    const single = earningCurrencies.length === 1 ? earningCurrencies[0] : null;
    return {
      wave: wave.wave,
      id: wave.id,
      label: wave.label,
      currencies,
      total: currencies.length,
      chargeable: currencies.filter((entry) => entry.chargeable).length,
      earning: earningCurrencies.length,
      // Only a single earning currency can be shown as one figure. Two
      // currencies in the same wave are never added together.
      singleCurrencyNet: single
        ? { currency: single.currency, netMinor: single.netMinor, netLabel: single.netLabel }
        : null,
    };
  });

  // A measured currency that belongs to no wave is reported, never dropped:
  // dropping it would make the measured total disagree with its breakdown.
  const unmapped = [...earnings.keys()]
    .filter((code) => !mapped.has(code))
    .map((code) => {
      const row = earnings.get(code);
      return { currency: code, netMinor: row.netMinor, netLabel: row.netLabel };
    });

  return {
    state,
    unmeasured: state === REVENUE_STATE.UNMEASURED,
    waves: result,
    summary: {
      markets: result.reduce((total, wave) => total + wave.total, 0),
      chargeable: result.reduce((total, wave) => total + wave.chargeable, 0),
      earning: result.reduce((total, wave) => total + wave.earning, 0),
      wavesEarning: result.filter((wave) => wave.earning > 0).length,
      wavesTotal: result.length,
      unmapped: unmapped.length,
    },
    unmapped,
  };
}
