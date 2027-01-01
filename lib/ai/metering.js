// Measurement of what actually happened. The control center must show zeros and
// an explicit "not measured" instead of an estimate, so every figure here comes
// from a recorded call and nowhere else.

export function emptyMeter() {
  return {
    calls: 0,
    tokensIn: 0,
    tokensOut: 0,
    errors: 0,
    totalLatencyMs: 0,
    byProvider: {},
    spend: {},
  };
}

function slot(meter, providerId) {
  if (!meter.byProvider[providerId]) {
    meter.byProvider[providerId] = {
      calls: 0,
      tokensIn: 0,
      tokensOut: 0,
      errors: 0,
      totalLatencyMs: 0,
    };
    meter.spend[providerId] = {};
  }
  return meter.byProvider[providerId];
}

/**
 * Record one completed call. An error still counts as a call: hiding failures
 * would make the error rate look better than reality.
 */
export function recordCall(
  meter = emptyMeter(),
  {
    providerId,
    ok = true,
    tokensIn = 0,
    tokensOut = 0,
    latencyMs = 0,
    cost = null,
    currency = null,
  } = {},
) {
  if (!providerId) return meter;
  const entry = slot(meter, providerId);
  const inTokens = nonNegativeInt(tokensIn);
  const outTokens = nonNegativeInt(tokensOut);
  const latency = nonNegativeNumber(latencyMs);

  entry.calls += 1;
  entry.tokensIn += inTokens;
  entry.tokensOut += outTokens;
  entry.totalLatencyMs += latency;
  if (!ok) entry.errors += 1;

  meter.calls += 1;
  meter.tokensIn += inTokens;
  meter.tokensOut += outTokens;
  meter.totalLatencyMs += latency;
  if (!ok) meter.errors += 1;

  // Spend is only recorded with an explicit positive amount and a currency. No
  // rate is ever applied by this module, and a zero line would be noise.
  if (cost !== null && cost !== undefined && currency) {
    const amount = nonNegativeNumber(cost);
    if (amount > 0) {
      const bucket = meter.spend[providerId];
      bucket[currency] = (bucket[currency] || 0) + amount;
    }
  }
  return meter;
}

function nonNegativeInt(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
}

function nonNegativeNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

/**
 * Public view: integer totals plus `null` where nothing has been measured, so a
 * UI cannot render a measured 0 % error rate for zero calls.
 */
export function summarizeMeter(meter = emptyMeter()) {
  const byProvider = Object.entries(meter.byProvider).map(([providerId, entry]) => ({
    providerId,
    calls: entry.calls,
    tokensIn: entry.tokensIn,
    tokensOut: entry.tokensOut,
    tokens: entry.tokensIn + entry.tokensOut,
    errors: entry.errors,
    errorRate: entry.calls ? entry.errors / entry.calls : null,
    averageLatencyMs: entry.calls ? Math.round(entry.totalLatencyMs / entry.calls) : null,
    spend: Object.entries(meter.spend[providerId] || {}).map(([currency, amount]) => ({
      currency,
      amount,
    })),
  }));

  return {
    calls: meter.calls,
    tokensIn: meter.tokensIn,
    tokensOut: meter.tokensOut,
    tokens: meter.tokensIn + meter.tokensOut,
    errors: meter.errors,
    // Averaging across providers with different latencies is only meaningful
    // once a call exists; otherwise the field is explicitly unknown.
    averageLatencyMs: meter.calls ? Math.round(meter.totalLatencyMs / meter.calls) : null,
    errorRate: meter.calls ? meter.errors / meter.calls : null,
    byProvider,
    measured: meter.calls > 0,
  };
}

export function mergeMeters(meters = []) {
  const merged = emptyMeter();
  for (const meter of meters) {
    if (!meter) continue;
    for (const [providerId, entry] of Object.entries(meter.byProvider || {})) {
      const target = slot(merged, providerId);
      target.calls += entry.calls || 0;
      target.tokensIn += entry.tokensIn || 0;
      target.tokensOut += entry.tokensOut || 0;
      target.errors += entry.errors || 0;
      target.totalLatencyMs += entry.totalLatencyMs || 0;
    }
    for (const [providerId, currencies] of Object.entries(meter.spend || {})) {
      merged.spend[providerId] = merged.spend[providerId] || {};
      for (const [currency, amount] of Object.entries(currencies)) {
        merged.spend[providerId][currency] =
          (merged.spend[providerId][currency] || 0) + amount;
      }
    }
    merged.calls += meter.calls || 0;
    merged.tokensIn += meter.tokensIn || 0;
    merged.tokensOut += meter.tokensOut || 0;
    merged.errors += meter.errors || 0;
    merged.totalLatencyMs += meter.totalLatencyMs || 0;
  }
  return merged;
}
