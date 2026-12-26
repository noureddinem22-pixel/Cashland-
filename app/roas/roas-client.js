"use client";

import { useEffect, useMemo, useState } from "react";
import { trackEvent } from "../../lib/analytics-client.js";
import { formatMoney } from "../../lib/billing/format.js";
import { getRoasCopy } from "../../lib/roas/copy.js";
import {
  MAX_ROAS_LINES,
  ROAS_CURRENCIES,
  ROAS_DEFAULTS,
  buildRoasCsv,
  calculateRoas,
} from "../../lib/roas/engine.js";

const PARAM_KEYS = [
  "vatRatePct",
  "platformFeePct",
  "affiliateFeePct",
  "paymentFeePct",
  "paymentFeeFixed",
  "shippingCostPerOrder",
];

const PARAM_LABELS = {
  vatRatePct: "vatLabel",
  platformFeePct: "platformLabel",
  affiliateFeePct: "affiliateLabel",
  paymentFeePct: "paymentLabel",
  paymentFeeFixed: "paymentFixedLabel",
  shippingCostPerOrder: "shippingLabel",
};

const PERCENT_PARAMS = new Set([
  "vatRatePct",
  "platformFeePct",
  "affiliateFeePct",
  "paymentFeePct",
]);

const EMPTY_LINE = {
  label: "",
  adSpend: "0",
  revenue: "0",
  cogs: "0",
  orders: "0",
};

function localeTag(locale) {
  if (locale === "en") return "en-GB";
  if (locale === "ar" || locale === "dz") return "ar-DZ-u-nu-latn";
  return "fr-FR";
}

function toInput(value, locale) {
  const text = String(value);
  return locale === "en" ? text : text.replace(".", ",");
}

function initialParams(locale) {
  return Object.fromEntries(
    PARAM_KEYS.map((key) => [key, toInput(ROAS_DEFAULTS[key], locale)]),
  );
}

function initialLines(locale) {
  return ROAS_DEFAULTS.lines.map((line) => ({
    label: line.label,
    adSpend: toInput(line.adSpend, locale),
    revenue: toInput(line.revenue, locale),
    cogs: toInput(line.cogs, locale),
    orders: String(line.orders),
  }));
}

export default function RoasClient({ locale = "fr" }) {
  const copy = useMemo(() => getRoasCopy(locale), [locale]);
  const [currency, setCurrency] = useState(ROAS_DEFAULTS.currency);
  const [params, setParams] = useState(() => initialParams(locale));
  const [lines, setLines] = useState(() => initialLines(locale));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    trackEvent("app_view", { app: "roas-claire", category: "marketing" });
  }, []);

  const outcome = useMemo(
    () => calculateRoas({ currency, ...params, lines }),
    [currency, params, lines],
  );

  const errors = useMemo(() => {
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
    () => new Intl.NumberFormat(tag, { maximumFractionDigits: 3 }),
    [tag],
  );
  const money = (minor) => formatMoney(minor, currency, tag);
  const ratio = (value) =>
    value === null || value === undefined
      ? "—"
      : numberFormat.format(value);
  const lineError = (index, field) =>
    errors[`lines[${index}].${field}`] || errors.lines || "";

  function touch() {
    setCopied(false);
  }

  function updateParam(key, value) {
    touch();
    setParams((current) => ({ ...current, [key]: value }));
  }

  function updateLine(index, field, value) {
    touch();
    setLines((current) =>
      current.map((line, position) =>
        position === index ? { ...line, [field]: value } : line,
      ),
    );
  }

  function addLine() {
    if (lines.length >= MAX_ROAS_LINES) return;
    touch();
    setLines((current) => [...current, { ...EMPTY_LINE }]);
  }

  function removeLine(index) {
    touch();
    setLines((current) =>
      current.length === 1
        ? [{ ...EMPTY_LINE }]
        : current.filter((_, position) => position !== index),
    );
  }

  function reset() {
    touch();
    setCurrency(ROAS_DEFAULTS.currency);
    setParams(initialParams(locale));
    setLines(initialLines(locale));
  }

  function summaryText() {
    if (!outcome.ok) return "";
    const result = outcome.result;
    const parts = [
      `${copy.summary.title} · ${currency}`,
      `${copy.summary.totals}: ${copy.kpis.roas} ${ratio(result.totals.roasHt)} · ${copy.kpis.breakeven} ${ratio(result.totals.breakevenRoas)} · ${copy.kpis.profit} ${money(result.totals.profit)} · ${copy.kpis.cpa} ${result.totals.cpa === null ? "—" : money(result.totals.cpa)}`,
    ];
    for (const line of result.lines) {
      parts.push(
        `${line.label || `#${line.index + 1}`}: ${copy.kpis.roas} ${ratio(line.metrics.roasHt)} · ${copy.kpis.profit} ${money(line.metrics.profit)}`,
      );
    }
    parts.push(`${copy.summary.formula}: ${copy.formula}`);
    return parts.join("\n");
  }

  async function copySummary() {
    const text = summaryText();
    if (!text) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const area = document.createElement("textarea");
        area.value = text;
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

  function downloadCsv() {
    if (!outcome.ok) return;
    const csv = buildRoasCsv(outcome.result);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `roas-${currency}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    trackEvent("app_export", {
      app: "roas-claire",
      category: "marketing",
      format: "csv",
      status: "ok",
    });
  }

  const totals = outcome.ok ? outcome.result.totals : null;
  const flags = outcome.ok ? outcome.result.flags : [];

  return (
    <div className="vt-wrap">
      <div className="vt-toolbar">
        <label className="vt-label" htmlFor="rs-currency">
          {copy.currencyLabel}
        </label>
        <select
          id="rs-currency"
          className="vt-input vt-select"
          value={currency}
          onChange={(event) => {
            touch();
            setCurrency(event.target.value);
          }}
        >
          {ROAS_CURRENCIES.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
      </div>

      <section className="vt-card" aria-labelledby="rs-params-title">
        <h2 id="rs-params-title">{copy.params.title}</h2>
        <div className="rs-params">
          {PARAM_KEYS.map((key) => {
            const isPercent = PERCENT_PARAMS.has(key);
            return (
              <div className="rs-param" key={key}>
                <label className="vt-label" htmlFor={`rs-${key}`}>
                  {copy.params[PARAM_LABELS[key]]}
                </label>
                <div className="vt-input-line">
                  <input
                    id={`rs-${key}`}
                    className="vt-input"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={params[key]}
                    onChange={(event) => updateParam(key, event.target.value)}
                    aria-invalid={Boolean(errors[key])}
                  />
                  <span className="vt-suffix">
                    {isPercent ? "%" : currency}
                  </span>
                </div>
                {errors[key] ? (
                  <p className="vt-error">
                    {copy.fieldErrors[errors[key]] || copy.fieldErrors.generic}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
        <p className="vt-hint">{copy.params.hint}</p>
      </section>

      <section className="vt-card" aria-labelledby="rs-table-title">
        <h2 id="rs-table-title">{copy.table.title}</h2>
        <p className="vt-hint">{copy.table.hint}</p>

        <div className="vt-scroll">
          <table className="vt-table" aria-label={copy.table.caption}>
            <thead>
              <tr>
                <th scope="col">{copy.table.campaign}</th>
                <th scope="col">{copy.table.adSpend}</th>
                <th scope="col">{copy.table.revenue}</th>
                <th scope="col">{copy.table.cogs}</th>
                <th scope="col">{copy.table.orders}</th>
                <th scope="col">{copy.table.roas}</th>
                <th scope="col">{copy.table.profit}</th>
                <th scope="col">
                  <span className="vt-sr-only">{copy.table.remove}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, index) => {
                const computed = outcome.ok
                  ? outcome.result.lines[index]
                  : null;
                return (
                  <tr key={index}>
                    <td>
                      <input
                        className="vt-input vt-cell"
                        type="text"
                        autoComplete="off"
                        aria-label={`${copy.table.campaign} ${index + 1}`}
                        placeholder={copy.table.campaignPlaceholder}
                        value={line.label}
                        onChange={(event) =>
                          updateLine(index, "label", event.target.value)
                        }
                      />
                    </td>
                    <td>
                      <input
                        className="vt-input vt-cell"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        aria-label={`${copy.table.adSpend} ${index + 1}`}
                        value={line.adSpend}
                        onChange={(event) =>
                          updateLine(index, "adSpend", event.target.value)
                        }
                        aria-invalid={Boolean(lineError(index, "adSpend"))}
                      />
                      {lineError(index, "adSpend") ? (
                        <span className="vt-cell-error">
                          {copy.fieldErrors[lineError(index, "adSpend")]}
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <input
                        className="vt-input vt-cell"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        aria-label={`${copy.table.revenue} ${index + 1}`}
                        value={line.revenue}
                        onChange={(event) =>
                          updateLine(index, "revenue", event.target.value)
                        }
                        aria-invalid={Boolean(lineError(index, "revenue"))}
                      />
                      {lineError(index, "revenue") ? (
                        <span className="vt-cell-error">
                          {copy.fieldErrors[lineError(index, "revenue")]}
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <input
                        className="vt-input vt-cell"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        aria-label={`${copy.table.cogs} ${index + 1}`}
                        value={line.cogs}
                        onChange={(event) =>
                          updateLine(index, "cogs", event.target.value)
                        }
                        aria-invalid={Boolean(lineError(index, "cogs"))}
                      />
                      {lineError(index, "cogs") ? (
                        <span className="vt-cell-error">
                          {copy.fieldErrors[lineError(index, "cogs")]}
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <input
                        className="vt-input vt-cell vt-cell-qty"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        aria-label={`${copy.table.orders} ${index + 1}`}
                        value={line.orders}
                        onChange={(event) =>
                          updateLine(index, "orders", event.target.value)
                        }
                        aria-invalid={Boolean(lineError(index, "orders"))}
                      />
                      {lineError(index, "orders") ? (
                        <span className="vt-cell-error">
                          {copy.fieldErrors[lineError(index, "orders")]}
                        </span>
                      ) : null}
                    </td>
                    <td className="vt-num">
                      {computed ? ratio(computed.metrics.roasHt) : "—"}
                    </td>
                    <td
                      className={`vt-num${computed && computed.metrics.profit < 0 ? " rs-negative" : ""}`}
                    >
                      {computed ? money(computed.metrics.profit) : "—"}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="vt-remove"
                        aria-label={`${copy.table.remove} ${index + 1}`}
                        onClick={() => removeLine(index)}
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {totals ? (
              <tfoot>
                <tr>
                  <th scope="row">{copy.table.total}</th>
                  <td className="vt-num">{money(totals.adSpend)}</td>
                  <td className="vt-num">{money(totals.gross)}</td>
                  <td className="vt-num">{money(totals.cogs)}</td>
                  <td className="vt-num">{numberFormat.format(totals.orders)}</td>
                  <td className="vt-num" data-testid="rs-total-roas">
                    {ratio(totals.roasHt)}
                  </td>
                  <td
                    className={`vt-num${totals.profit < 0 ? " rs-negative" : ""}`}
                  >
                    {money(totals.profit)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>

        <div className="vt-invoice-actions">
          <button
            type="button"
            className="plan-cta secondary"
            onClick={addLine}
            disabled={lines.length >= MAX_ROAS_LINES}
          >
            {copy.table.add}
          </button>
          {lines.length >= MAX_ROAS_LINES ? (
            <span className="vt-hint">
              {copy.fieldErrors.ROAS_LINES_TOO_MANY}
            </span>
          ) : null}
        </div>

        {!outcome.ok ? (
          <p className="vt-error">{copy.fieldErrors.generic}</p>
        ) : (
          <dl className="vt-tiles rs-kpis">
            <div className="vt-tile">
              <dt>{copy.kpis.roas}</dt>
              <dd data-testid="rs-roas">{ratio(totals.roasHt)}</dd>
            </div>
            <div className="vt-tile">
              <dt>{copy.kpis.roasGross}</dt>
              <dd>{ratio(totals.roasGross)}</dd>
            </div>
            <div className="vt-tile">
              <dt>{copy.kpis.breakeven}</dt>
              <dd data-testid="rs-breakeven">{ratio(totals.breakevenRoas)}</dd>
            </div>
            <div className={`vt-tile${totals.profit >= 0 ? " vt-tile-ttc" : ""}`}>
              <dt>{copy.kpis.profit}</dt>
              <dd
                data-testid="rs-profit"
                className={totals.profit < 0 ? "rs-negative" : undefined}
              >
                {money(totals.profit)}
              </dd>
            </div>
            <div className="vt-tile">
              <dt>{copy.kpis.cpa}</dt>
              <dd>{totals.cpa === null ? "—" : money(totals.cpa)}</dd>
            </div>
            <div className="vt-tile">
              <dt>{copy.kpis.maxCpa}</dt>
              <dd>{totals.maxCpa === null ? "—" : money(totals.maxCpa)}</dd>
            </div>
          </dl>
        )}

        <p className="vt-hint">{copy.kpis.blendedNote}</p>

        {flags.length ? (
          <ul className="rs-flags">
            {flags.map((item) => (
              <li
                key={item.code}
                className={`rs-flag${item.severity === "high" ? " high" : ""}`}
              >
                {copy.flags[item.code]}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="vt-actions">
          <button
            type="button"
            className="plan-cta"
            onClick={copySummary}
            disabled={!outcome.ok}
          >
            {copied ? copy.actions.copied : copy.actions.copy}
          </button>
          <button
            type="button"
            className="plan-cta secondary"
            onClick={downloadCsv}
            disabled={!outcome.ok}
          >
            {copy.actions.csv}
          </button>
          <button
            type="button"
            className="plan-cta secondary"
            onClick={reset}
          >
            {copy.actions.reset}
          </button>
        </div>

        <p className="vt-disclaimer">{copy.disclaimer}</p>
      </section>

      <section className="vt-card" aria-labelledby="rs-formula-title">
        <h2 id="rs-formula-title">{copy.formulaTitle}</h2>
        <p className="vt-hint">{copy.formula}</p>
      </section>
    </div>
  );
}
