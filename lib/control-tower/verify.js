// Pure contract for the production control tower payload.
//
// `verify:prod` proved the prices and the chat but never the tower itself, so a
// deployment could ship a tower that renders nothing and still be called green.
// This module asserts structural invariants only: no business value that depends
// on the owner's configuration, and no magic count that a legitimate addition
// (a new app, a new currency) would break.

import { PRICE_BOOK } from "../billing/pricing.js";

export const TOWER_OWNERS = Object.freeze(["owner", "agent", "market"]);
export const PRICE_BOOK_CURRENCIES = Object.freeze(
  Object.keys(PRICE_BOOK.plans.pro.monthly),
);

const isNonEmptyString = (value) => typeof value === "string" && value.length > 0;

export function checkControlTower(payload) {
  const errors = [];
  const body = payload && typeof payload === "object" ? payload : null;
  if (!body) return { ok: false, errors: ["EMPTY_PAYLOAD"] };

  if (body.status !== "ok") errors.push("STATUS_NOT_OK");

  const apps = body.snapshot?.apps;
  if (!Array.isArray(apps) || apps.length === 0) {
    errors.push("SNAPSHOT_MISSING");
  } else if (
    apps.some(
      (app) =>
        !isNonEmptyString(app.id) ||
        !isNonEmptyString(app.status) ||
        typeof app.readinessPercent !== "number" ||
        app.readinessPercent < 0 ||
        app.readinessPercent > 100,
    )
  ) {
    errors.push("SNAPSHOT_APP_SHAPE");
  }

  const google = body.google;
  if (!google || !Array.isArray(google.checks) || google.checks.length === 0) {
    errors.push("GOOGLE_MISSING");
  } else {
    if (google.total !== google.checks.length) errors.push("GOOGLE_TOTAL");
    if (google.ok !== google.checks.filter((check) => check.ok).length) {
      errors.push("GOOGLE_OK_MISMATCH");
    }
    if (google.checks.some((check) => !isNonEmptyString(check.code))) {
      errors.push("GOOGLE_CHECK_CODE");
    }
    if (google.blockers.some((check) => !TOWER_OWNERS.includes(check.owner))) {
      errors.push("GOOGLE_OWNER_UNKNOWN");
    }
  }

  const summary = body.markets?.summary;
  if (!summary) {
    errors.push("MARKETS_MISSING");
  } else {
    // The gate must cover the whole price book: a currency that is sold but not
    // gated would be invisible in the tower.
    if (summary.total !== PRICE_BOOK_CURRENCIES.length) errors.push("MARKETS_TOTAL");
    const classified =
      summary.checkout + summary.manual + summary.prepared + summary.blocked;
    if (classified !== summary.total) errors.push("MARKETS_STATUS_SUM");
    if (summary.chargeable !== summary.checkout + summary.manual) {
      errors.push("MARKETS_CHARGEABLE_SUM");
    }
    if (summary.strictReady > summary.chargeable) {
      errors.push("MARKETS_STRICT_OVER_CHARGEABLE");
    }
  }

  const waves = body.markets?.byWave;
  if (!Array.isArray(waves) || waves.length === 0) {
    errors.push("WAVES_MISSING");
  } else {
    const waveTotal = waves.reduce((sum, wave) => sum + wave.total, 0);
    if (waveTotal !== body.markets.summary?.total) errors.push("WAVES_TOTAL");
  }

  return { ok: errors.length === 0, errors };
}
