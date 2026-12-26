"use client";

import { useEffect, useMemo, useState } from "react";
import { trackEvent } from "../../lib/analytics-client.js";
import { formatMoney } from "../../lib/billing/format.js";
import { getMarginCopy } from "../../lib/margin/copy.js";
import {
  MARGIN_CURRENCIES,
  MARGIN_DEFAULTS,
  MARGIN_FIELDS,
  MARGIN_PRESETS,
  calculateMargin,
} from "../../lib/margin/engine.js";

const GROUPS = ["sale", "costs", "fees", "acquisition"];

const TILES = [
  ["gross", (r) => r.perOrder.gross],
  ["vat", (r) => r.perOrder.vat],
  ["net", (r) => r.perOrder.net],
  ["fees", (r) => r.perOrder.fees],
  ["cost", (r) => r.perOrder.cogs + r.perOrder.shippingCost],
  ["ads", (r) => r.perOrder.adCost],
  ["returns", (r) => r.perOrder.returnCost],
];

function initialValues(locale) {
  const decimal = locale === "en" ? "." : ",";
  return Object.fromEntries(
    Object.entries(MARGIN_DEFAULTS).map(([key, value]) => [
      key,
      typeof value === "number"
        ? String(value).replace(".", decimal)
        : String(value),
    ]),
  );
}

function localeTag(locale) {
  if (locale === "en") return "en-GB";
  if (locale === "ar" || locale === "dz") return "ar-DZ-u-nu-latn";
  return "fr-FR";
}

function tone(result) {
  if (result.perOrder.expectedProfit < 0) return "neg";
  if (
    result.perOrder.expectedMarginPct !== null &&
    result.perOrder.expectedMarginPct < 10
  ) {
    return "warn";
  }
  return "pos";
}

export default function MarginClient({ locale = "fr" }) {
  const copy = useMemo(() => getMarginCopy(locale), [locale]);
  const [values, setValues] = useState(() => initialValues(locale));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    trackEvent("app_view", { app: "marge-nette", category: "finance" });
  }, []);

  const outcome = useMemo(() => calculateMargin(values), [values]);
  const result = outcome.ok ? outcome.result : null;

  const errorByField = useMemo(() => {
    const map = {};
    if (!outcome.ok) {
      for (const error of outcome.errors) {
        if (!map[error.field]) map[error.field] = error.code;
      }
    }
    return map;
  }, [outcome]);

  const tag = localeTag(locale);
  const numberFormat = useMemo(
    () => new Intl.NumberFormat(tag, { maximumFractionDigits: 1 }),
    [tag],
  );
  const money = (minor) =>
    formatMoney(minor, result?.currency || "EUR", tag);
  const moneyOrDash = (minor) =>
    minor === null || minor === undefined ? "—" : money(minor);
  const percent = (value) => {
    if (value === null || value === undefined) return "—";
    const suffix = locale === "fr" ? " %" : "%";
    return `${numberFormat.format(value)}${suffix}`;
  };

  function update(name, value) {
    setCopied(false);
    setValues((current) => ({ ...current, [name]: value }));
  }

  function applyPreset(id) {
    const preset = MARGIN_PRESETS[id];
    if (!preset) return;
    setCopied(false);
    setValues((current) => {
      const next = { ...current };
      for (const [key, value] of Object.entries(preset)) {
        next[key] = String(value);
      }
      return next;
    });
  }

  function reset() {
    setCopied(false);
    setValues(initialValues(locale));
  }

  async function copySummary() {
    if (!result) return;
    const summary = [
      `${copy.summaryTitle} · ${money(result.perOrder.gross)}`,
      `${copy.summaryMargin}: ${money(result.perOrder.expectedProfit)} (${percent(result.perOrder.expectedMarginPct)})`,
      `${copy.summaryThresholds}: ${copy.thresholds.breakevenAd} ${moneyOrDash(result.thresholds.breakevenAd)} · ${copy.thresholds.breakevenPrice} ${moneyOrDash(result.thresholds.breakevenPrice)} · ${copy.thresholds.maxDiscount} ${percent(result.thresholds.maxDiscountPct)}`,
      `${copy.summaryProjection}: ${numberFormat.format(result.monthly.orders)} ${copy.result.orders} → ${money(result.monthly.expectedProfit)}`,
    ].join("\n");

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summary);
      } else {
        const area = document.createElement("textarea");
        area.value = summary;
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mn-wrap">
      <div className="mn-grid">
        <section className="mn-panel" aria-labelledby="mn-inputs-title">
          <div className="mn-panel-head">
            <h2 id="mn-inputs-title">{copy.presetsLabel}</h2>
            <div className="mn-presets">
              {Object.keys(MARGIN_PRESETS).map((id) => (
                <button
                  key={id}
                  type="button"
                  className="mn-preset"
                  onClick={() => applyPreset(id)}
                  title={copy.presets[id].hint}
                >
                  {copy.presets[id].label}
                </button>
              ))}
            </div>
          </div>

          <div className="mn-currency">
            <label className="mn-label" htmlFor="mn-currency">
              {copy.currencyLabel}
            </label>
            <select
              id="mn-currency"
              className="mn-input"
              value={values.currency}
              onChange={(event) => update("currency", event.target.value)}
            >
              {MARGIN_CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
            {errorByField.currency ? (
              <p className="mn-error">
                {copy.fieldErrors[errorByField.currency]}
              </p>
            ) : null}
          </div>

          {GROUPS.map((group) => (
            <fieldset className="mn-group" key={group}>
              <legend>{copy.groups[group]}</legend>
              {MARGIN_FIELDS.filter((field) => field.group === group).map(
                (field) => {
                  const errorCode = errorByField[field.name];
                  const id = `mn-${field.name}`;
                  const suffix =
                    field.type === "money"
                      ? values.currency
                      : field.type === "percent"
                        ? "%"
                        : "";
                  return (
                    <div className="mn-field" key={field.name}>
                      <label className="mn-label" htmlFor={id}>
                        {copy.fields[field.name].label}
                        {suffix ? (
                          <span className="mn-suffix">{suffix}</span>
                        ) : null}
                      </label>
                      <input
                        id={id}
                        className="mn-input"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        value={values[field.name]}
                        onChange={(event) =>
                          update(field.name, event.target.value)
                        }
                        aria-invalid={Boolean(errorCode)}
                        aria-describedby={`${id}-hint`}
                      />
                      <p className="mn-hint" id={`${id}-hint`}>
                        {copy.fields[field.name].hint}
                      </p>
                      {errorCode ? (
                        <p className="mn-error">
                          {copy.fieldErrors[errorCode] || copy.invalid}
                        </p>
                      ) : null}
                    </div>
                  );
                },
              )}
            </fieldset>
          ))}

          <div className="mn-actions">
            <button
              type="button"
              className="plan-cta"
              onClick={copySummary}
              disabled={!result}
            >
              {copied ? copy.actions.copied : copy.actions.copy}
            </button>
            <button
              type="button"
              className="plan-cta secondary"
              onClick={reset}
            >
              {copy.actions.reset}
            </button>
          </div>
          {!result ? <p className="mn-error">{copy.invalid}</p> : null}
        </section>

        <section className="mn-results">
          <h2>{copy.result.title}</h2>
          {!result ? (
            <p className="mn-empty">{copy.result.empty}</p>
          ) : (
            <>
              <p className={`mn-headline mn-${tone(result)}`} aria-live="polite">
                <strong data-testid="mn-profit">
                  {money(result.perOrder.expectedProfit)}
                </strong>
                <span>{copy.result.perOrder}</span>
              </p>
              <p className="mn-sub">
                {copy.result.expected} ·{" "}
                <span data-testid="mn-margin">
                  {copy.result.marginRate} {percent(result.perOrder.expectedMarginPct)}
                </span>
              </p>

              <dl className="mn-tiles">
                {TILES.map(([key, read]) => (
                  <div className="mn-tile" key={key}>
                    <dt>{copy.result.tiles[key]}</dt>
                    <dd>{money(read(result))}</dd>
                  </div>
                ))}
              </dl>

              <h3>{copy.thresholds.title}</h3>
              <dl className="mn-thresholds">
                <div>
                  <dt>{copy.thresholds.breakevenAd}</dt>
                  <dd data-testid="mn-breakeven-ad">
                    {moneyOrDash(result.thresholds.breakevenAd)}
                  </dd>
                </div>
                <div>
                  <dt>{copy.thresholds.breakevenPrice}</dt>
                  <dd>
                    {result.thresholds.priceReachable
                      ? moneyOrDash(result.thresholds.breakevenPrice)
                      : copy.thresholds.unreachable}
                  </dd>
                </div>
                <div>
                  <dt>{copy.thresholds.maxDiscount}</dt>
                  <dd>{percent(result.thresholds.maxDiscountPct)}</dd>
                </div>
                <div>
                  <dt>{copy.thresholds.targetPrice}</dt>
                  <dd>
                    {result.thresholds.targetPrice === null
                      ? copy.thresholds.unreachable
                      : money(result.thresholds.targetPrice)}
                  </dd>
                </div>
              </dl>

              <h3>{copy.result.monthlyTitle}</h3>
              <dl className="mn-thresholds">
                <div>
                  <dt>{copy.result.orders}</dt>
                  <dd>
                    {numberFormat.format(result.monthly.orders)}
                  </dd>
                </div>
                <div>
                  <dt>{copy.result.monthlyProfit}</dt>
                  <dd>{money(result.monthly.expectedProfit)}</dd>
                </div>
                <div>
                  <dt>{copy.result.monthlyRevenue}</dt>
                  <dd>{money(result.monthly.netRevenue)}</dd>
                </div>
                <div>
                  <dt>{copy.result.monthlyAds}</dt>
                  <dd>{money(result.monthly.adSpend)}</dd>
                </div>
              </dl>

              {result.flags.length ? (
                <ul className="mn-flags" data-testid="mn-flags">
                  {result.flags.map((entry) => (
                    <li className={`mn-flag mn-flag-${entry.severity}`} key={entry.code}>
                      {copy.flags[entry.code]}
                    </li>
                  ))}
                </ul>
              ) : null}

              <details className="mn-assumptions">
                <summary>{copy.assumptionsTitle}</summary>
                <ul>
                  {copy.assumptions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </details>

              <p className="mn-note">{copy.note}</p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
