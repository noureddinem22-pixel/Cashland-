"use client";

import { useMemo, useState } from "react";
import { calculateCalc, formatCalcValue, toCalcNumber } from "../../lib/calc/engine.js";
import { getCalcSpec } from "../../lib/calc/specs.js";

// Currencies a seller can realistically charge in, independent from the billing
// price book: a calculator must keep working when a provider price is removed.
const CURRENCIES = [
  "EUR",
  "USD",
  "GBP",
  "CHF",
  "AED",
  "SAR",
  "KWD",
  "QAR",
  "DZD",
  "MAD",
  "TND",
  "XOF",
  "NGN",
  "CAD",
  "TRY",
  "BRL",
];

const INTL_LOCALE = { fr: "fr-FR", en: "en-GB", ar: "ar", dz: "ar-DZ" };

function defaultsOf(spec) {
  const values = {};
  for (const field of spec.fields) values[field.key] = String(field.default ?? "");
  values.currency = spec.defaultCurrency;
  return values;
}

export default function CalculatorClient({ specId, copy, locale = "fr" }) {
  // The spec is resolved here, not passed from the server: a spec carries its
  // `compute` function, which cannot cross the server/client boundary.
  const spec = useMemo(() => getCalcSpec(specId), [specId]);
  const [state, setState] = useState(() => defaultsOf(spec));
  const intlLocale = INTL_LOCALE[locale] || "fr-FR";

  const outcome = useMemo(() => {
    const input = { currency: state.currency };
    for (const field of spec.fields) {
      const value = toCalcNumber(state[field.key]);
      if (value !== null) input[field.key] = value;
    }
    return calculateCalc(spec, input);
  }, [spec, state]);

  function update(key, value) {
    setState((previous) => ({ ...previous, [key]: value }));
  }

  const errors = new Map(
    (outcome.errors || []).map((error) => [error.field, error.code]),
  );

  return (
    <section className="calc-panel" aria-label={copy.name}>

      <div className="calc-fields">
        <label className="calc-field" htmlFor="calc-currency">
          <span>{copy.currencyLabel}</span>
          <select
            id="calc-currency"
            value={state.currency}
            onChange={(event) => update("currency", event.target.value)}
          >
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </label>

        {spec.fields.map((field) => {
          const errorCode = errors.get(field.key);
          return (
            <label className="calc-field" key={field.key} htmlFor={`calc-${field.key}`}>
              <span>{copy.fields[field.key]}</span>
              <input
                id={`calc-${field.key}`}
                type="number"
                inputMode={field.type === "integer" ? "numeric" : "decimal"}
                step={field.type === "integer" ? "1" : "0.01"}
                min={field.min ?? 0}
                value={state[field.key] ?? ""}
                aria-invalid={errorCode ? "true" : undefined}
                aria-describedby={errorCode ? `calc-${field.key}-error` : undefined}
                onChange={(event) => update(field.key, event.target.value)}
              />
              {errorCode ? (
                <em id={`calc-${field.key}-error`} className="calc-error">
                  {copy[errorCode] || errorCode}
                </em>
              ) : null}
            </label>
          );
        })}
      </div>

      <div className="calc-results" aria-live="polite">
        {spec.outputs.map((output) => (
          <div className="calc-result" key={output.key} data-output={output.key}>
            <span className="calc-result-label">{copy.outputs[output.key]}</span>
            <strong className="calc-result-value">
              {formatCalcValue(
                outcome.outputs?.[output.key],
                output,
                outcome.currency || state.currency,
                intlLocale,
              )}
            </strong>
          </div>
        ))}
      </div>

      {outcome.flags?.length ? (
        <ul className="calc-flags">
          {outcome.flags.map((flag) => (
            <li key={flag} className="notice" role="status">
              {copy.flags?.[flag] || flag}
            </li>
          ))}
        </ul>
      ) : null}

      <button
        type="button"
        className="plan-cta secondary"
        onClick={() => setState(defaultsOf(spec))}
      >
        {copy.reset}
      </button>

      <p className="calc-disclaimer">{copy.disclaimer}</p>
    </section>
  );
}
