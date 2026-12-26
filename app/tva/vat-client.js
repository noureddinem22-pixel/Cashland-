"use client";

import { useEffect, useMemo, useState } from "react";
import { trackEvent } from "../../lib/analytics-client.js";
import { formatMoney } from "../../lib/billing/format.js";
import { getVatCopy } from "../../lib/vat/copy.js";
import {
  MAX_VAT_LINES,
  VAT_CURRENCIES,
  VAT_RATES,
  buildVatCsv,
  calculateVat,
} from "../../lib/vat/engine.js";

const EMPTY_LINE = {
  label: "",
  quantity: "1",
  unitPrice: "0",
  basis: "ht",
  ratePct: "20",
};

function localeTag(locale) {
  if (locale === "en") return "en-GB";
  if (locale === "ar" || locale === "dz") return "ar-DZ-u-nu-latn";
  return "fr-FR";
}

function decimal(value, locale) {
  const text = String(value);
  return locale === "en" ? text : text.replace(".", ",");
}

function rateMatches(value, rate) {
  const parsed = Number(String(value).replace(",", "."));
  return Number.isFinite(parsed) && Math.abs(parsed - rate) < 0.0001;
}

export default function VatClient({ locale = "fr" }) {
  const copy = useMemo(() => getVatCopy(locale), [locale]);
  const [currency, setCurrency] = useState("EUR");
  const [rounding, setRounding] = useState("line");
  const [amount, setAmount] = useState({
    value: decimal(100, locale),
    basis: "ht",
    ratePct: decimal(20, locale),
  });
  const [lines, setLines] = useState([
    { ...EMPTY_LINE, quantity: "2", unitPrice: decimal(19.9, locale) },
    { ...EMPTY_LINE, quantity: "1", unitPrice: decimal(4.9, locale) },
  ]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    trackEvent("app_view", { app: "tva-claire", category: "finance" });
  }, []);

  const amountOutcome = useMemo(
    () => calculateVat({ currency, ...amount }),
    [currency, amount],
  );
  const invoiceOutcome = useMemo(
    () => calculateVat({ currency, rounding, lines }),
    [currency, rounding, lines],
  );

  const amountError = useMemo(() => {
    const map = {};
    if (!amountOutcome.ok) {
      for (const error of amountOutcome.errors) {
        if (!map[error.field]) map[error.field] = error.code;
      }
    }
    return map;
  }, [amountOutcome]);

  const lineErrors = useMemo(() => {
    const map = {};
    if (!invoiceOutcome.ok) {
      for (const error of invoiceOutcome.errors) {
        if (!map[error.field]) map[error.field] = error.code;
      }
    }
    return map;
  }, [invoiceOutcome]);

  const tag = localeTag(locale);
  const numberFormat = useMemo(
    () => new Intl.NumberFormat(tag, { maximumFractionDigits: 3 }),
    [tag],
  );
  const money = (minor) => formatMoney(minor, currency, tag);
  const percent = (value) => {
    const suffix = locale === "fr" ? " %" : "%";
    return `${numberFormat.format(value)}${suffix}`;
  };
  const lineError = (index, field) =>
    lineErrors[`lines[${index}].${field}`] ||
    lineErrors.lines ||
    "";

  function updateAmount(field, value) {
    setCopied(false);
    setAmount((current) => ({ ...current, [field]: value }));
  }

  function updateLine(index, field, value) {
    setCopied(false);
    setLines((current) =>
      current.map((line, position) =>
        position === index ? { ...line, [field]: value } : line,
      ),
    );
  }

  function addLine() {
    if (lines.length >= MAX_VAT_LINES) return;
    const lastRate = lines[lines.length - 1]?.ratePct || "20";
    setCopied(false);
    setLines((current) => [...current, { ...EMPTY_LINE, ratePct: lastRate }]);
  }

  function removeLine(index) {
    setCopied(false);
    setLines((current) =>
      current.length === 1
        ? [{ ...EMPTY_LINE, ratePct: current[0].ratePct }]
        : current.filter((_, position) => position !== index),
    );
  }

  function reset() {
    setCopied(false);
    setRounding("line");
    setAmount({
      value: decimal(100, locale),
      basis: "ht",
      ratePct: decimal(20, locale),
    });
    setLines([
      { ...EMPTY_LINE, quantity: "2", unitPrice: decimal(19.9, locale) },
      { ...EMPTY_LINE, quantity: "1", unitPrice: decimal(4.9, locale) },
    ]);
  }

  function summaryText() {
    const parts = [];
    parts.push(`${copy.summary.title} · ${currency}`);
    if (amountOutcome.ok) {
      const result = amountOutcome.result;
      parts.push(
        `${copy.summary.amount}: ${money(result.ht)} ${copy.amount.htLabel} · ${copy.amount.resultVat} ${money(result.vat)} · ${money(result.ttc)} ${copy.amount.ttcLabel}`,
      );
    }
    if (invoiceOutcome.ok) {
      const result = invoiceOutcome.result;
      parts.push(
        `${copy.summary.totals}: ${copy.amount.htLabel} ${money(result.totals.ht)} · ${copy.amount.resultVat} ${money(result.totals.vat)} · ${copy.amount.ttcLabel} ${money(result.totals.ttc)}`,
      );
      parts.push(
        `${copy.summary.byRate}: ${result.rates
          .map(
            (rate) =>
              `${percent(rate.ratePct)} → ${copy.amount.htLabel} ${money(rate.ht)} / ${copy.amount.resultVat} ${money(rate.vat)} / ${copy.amount.ttcLabel} ${money(rate.ttc)}`,
          )
          .join(" | ")}`,
      );
    }
    return parts.join("\n");
  }

  async function copySummary() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText());
      } else {
        const area = document.createElement("textarea");
        area.value = summaryText();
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
    if (!invoiceOutcome.ok) return;
    const csv = buildVatCsv(invoiceOutcome.result);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `tva-${currency}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    trackEvent("app_export", {
      app: "tva-claire",
      category: "finance",
      format: "csv",
      status: "ok",
    });
  }

  return (
    <div className="vt-wrap">
      <div className="vt-toolbar">
        <label className="vt-label" htmlFor="vt-currency">
          {copy.currencyLabel}
        </label>
        <select
          id="vt-currency"
          className="vt-input vt-select"
          value={currency}
          onChange={(event) => {
            setCopied(false);
            setCurrency(event.target.value);
          }}
        >
          {VAT_CURRENCIES.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
      </div>

      <section className="vt-card" aria-labelledby="vt-amount-title">
        <h2 id="vt-amount-title">{copy.amount.title}</h2>

        <div className="vt-row">
          <span className="vt-label">{copy.amount.basisLabel}</span>
          <div className="vt-chips" role="group" aria-label={copy.amount.basisLabel}>
            {["ht", "ttc"].map((basis) => (
              <button
                key={basis}
                type="button"
                className={`vt-chip${amount.basis === basis ? " active" : ""}`}
                aria-pressed={amount.basis === basis}
                onClick={() => updateAmount("basis", basis)}
              >
                {basis === "ht" ? copy.amount.htLabel : copy.amount.ttcLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="vt-row">
          <label className="vt-label" htmlFor="vt-value">
            {copy.amount.valueLabel}
          </label>
          <div className="vt-input-line">
            <input
              id="vt-value"
              className="vt-input"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={amount.value}
              onChange={(event) => updateAmount("value", event.target.value)}
              aria-invalid={Boolean(amountError.value)}
              aria-describedby="vt-value-hint"
            />
            <span className="vt-suffix">{currency}</span>
          </div>
          <p className="vt-hint" id="vt-value-hint">
            {copy.amount.valueHint}
          </p>
          {amountError.value ? (
            <p className="vt-error">{copy.fieldErrors[amountError.value]}</p>
          ) : null}
        </div>

        <div className="vt-row">
          <span className="vt-label">{copy.amount.rateLabel}</span>
          <div className="vt-chips" role="group" aria-label={copy.amount.rateLabel}>
            {VAT_RATES.map((rate) => (
              <button
                key={rate}
                type="button"
                className={`vt-chip${rateMatches(amount.ratePct, rate) ? " active" : ""}`}
                aria-pressed={rateMatches(amount.ratePct, rate)}
                onClick={() => updateAmount("ratePct", decimal(rate, locale))}
              >
                {percent(rate)}
              </button>
            ))}
          </div>
          <div className="vt-input-line vt-custom-rate">
            <label className="vt-label" htmlFor="vt-rate">
              {copy.amount.customRateLabel}
            </label>
            <input
              id="vt-rate"
              className="vt-input"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={amount.ratePct}
              onChange={(event) => updateAmount("ratePct", event.target.value)}
              aria-invalid={Boolean(amountError.ratePct)}
            />
            <span className="vt-suffix">%</span>
          </div>
          {amountError.ratePct ? (
            <p className="vt-error">{copy.fieldErrors[amountError.ratePct]}</p>
          ) : null}
        </div>

        {amountOutcome.ok ? (
          <dl className="vt-tiles">
            <div className="vt-tile">
              <dt>{copy.amount.resultHt}</dt>
              <dd>{money(amountOutcome.result.ht)}</dd>
            </div>
            <div className="vt-tile vt-tile-vat">
              <dt>{copy.amount.resultVat}</dt>
              <dd>{money(amountOutcome.result.vat)}</dd>
            </div>
            <div className="vt-tile vt-tile-ttc">
              <dt>{copy.amount.resultTtc}</dt>
              <dd data-testid="vt-amount-ttc">
                {money(amountOutcome.result.ttc)}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="vt-error">{copy.invalid}</p>
        )}
        <p className="vt-hint">
          {amount.basis === "ttc"
            ? copy.amount.formulaTtc
            : copy.amount.formulaHt}
        </p>
      </section>

      <section className="vt-card" aria-labelledby="vt-invoice-title">
        <h2 id="vt-invoice-title">{copy.invoice.title}</h2>
        <p className="vt-hint">{copy.invoice.intro}</p>

        <div className="vt-row vt-rounding">
          <label className="vt-label" htmlFor="vt-rounding">
            {copy.invoice.roundingLabel}
          </label>
          <select
            id="vt-rounding"
            className="vt-input vt-select"
            value={rounding}
            onChange={(event) => {
              setCopied(false);
              setRounding(event.target.value);
            }}
          >
            <option value="line">{copy.invoice.roundingLine}</option>
            <option value="total">{copy.invoice.roundingTotal}</option>
          </select>
          <p className="vt-hint">{copy.invoice.roundingHint}</p>
        </div>

        <div className="vt-scroll">
          <table className="vt-table">
            <thead>
              <tr>
                <th scope="col">{copy.invoice.labelCol}</th>
                <th scope="col">{copy.invoice.qtyCol}</th>
                <th scope="col">{copy.invoice.priceCol}</th>
                <th scope="col">{copy.invoice.basisCol}</th>
                <th scope="col">{copy.invoice.rateCol}</th>
                <th scope="col">{copy.invoice.htCol}</th>
                <th scope="col">{copy.invoice.vatCol}</th>
                <th scope="col">{copy.invoice.ttcCol}</th>
                <th scope="col">
                  <span className="vt-sr-only">{copy.invoice.removeLine}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, index) => {
                const computed = invoiceOutcome.ok
                  ? invoiceOutcome.result.lines[index]
                  : null;
                return (
                  <tr key={index}>
                    <td>
                      <input
                        className="vt-input vt-cell"
                        type="text"
                        autoComplete="off"
                        aria-label={`${copy.invoice.lineLabel} ${index + 1}`}
                        placeholder={copy.invoice.linePlaceholder}
                        value={line.label}
                        onChange={(event) =>
                          updateLine(index, "label", event.target.value)
                        }
                      />
                    </td>
                    <td>
                      <input
                        className="vt-input vt-cell vt-cell-qty"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        aria-label={`${copy.invoice.qtyCol} ${index + 1}`}
                        value={line.quantity}
                        onChange={(event) =>
                          updateLine(index, "quantity", event.target.value)
                        }
                        aria-invalid={Boolean(lineError(index, "quantity"))}
                      />
                      {lineError(index, "quantity") ? (
                        <span className="vt-cell-error">
                          {copy.fieldErrors[lineError(index, "quantity")]}
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <input
                        className="vt-input vt-cell vt-cell-price"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        aria-label={`${copy.invoice.priceCol} ${index + 1}`}
                        value={line.unitPrice}
                        onChange={(event) =>
                          updateLine(index, "unitPrice", event.target.value)
                        }
                        aria-invalid={Boolean(lineError(index, "unitPrice"))}
                      />
                      {lineError(index, "unitPrice") ? (
                        <span className="vt-cell-error">
                          {copy.fieldErrors[lineError(index, "unitPrice")]}
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <select
                        className="vt-input vt-cell"
                        aria-label={`${copy.invoice.basisCol} ${index + 1}`}
                        value={line.basis}
                        onChange={(event) =>
                          updateLine(index, "basis", event.target.value)
                        }
                      >
                        <option value="ht">{copy.amount.htLabel}</option>
                        <option value="ttc">{copy.amount.ttcLabel}</option>
                      </select>
                    </td>
                    <td>
                      <input
                        className="vt-input vt-cell vt-cell-rate"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        aria-label={`${copy.invoice.rateCol} ${index + 1}`}
                        value={line.ratePct}
                        onChange={(event) =>
                          updateLine(index, "ratePct", event.target.value)
                        }
                        aria-invalid={Boolean(lineError(index, "ratePct"))}
                      />
                      {lineError(index, "ratePct") ? (
                        <span className="vt-cell-error">
                          {copy.fieldErrors[lineError(index, "ratePct")]}
                        </span>
                      ) : null}
                    </td>
                    <td className="vt-num">
                      {computed ? money(computed.ht) : "—"}
                    </td>
                    <td className="vt-num">
                      {computed ? money(computed.vat) : "—"}
                    </td>
                    <td className="vt-num">
                      {computed ? money(computed.ttc) : "—"}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="vt-remove"
                        onClick={() => removeLine(index)}
                        aria-label={`${copy.invoice.removeLine} ${index + 1}`}
                        title={copy.invoice.removeLine}
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="vt-invoice-actions">
          <button
            type="button"
            className="plan-cta secondary"
            onClick={addLine}
            disabled={lines.length >= MAX_VAT_LINES}
          >
            {copy.invoice.addLine}
          </button>
          {lines.length >= MAX_VAT_LINES ? (
            <span className="vt-hint">{copy.invoice.maxReached}</span>
          ) : null}
        </div>

        {invoiceOutcome.ok ? (
          <>
            <dl className="vt-totals">
              <div>
                <dt>{copy.invoice.totals}</dt>
                <dd data-testid="vt-invoice-total">
                  {money(invoiceOutcome.result.totals.ttc)}
                </dd>
              </div>
              <div>
                <dt>{copy.amount.htLabel}</dt>
                <dd>{money(invoiceOutcome.result.totals.ht)}</dd>
              </div>
              <div>
                <dt>{copy.amount.resultVat}</dt>
                <dd>{money(invoiceOutcome.result.totals.vat)}</dd>
              </div>
            </dl>

            <h3>{copy.invoice.byRate}</h3>
            <table className="vt-table vt-rate-table">
              <thead>
                <tr>
                  <th scope="col">{copy.invoice.rateColLabel}</th>
                  <th scope="col">{copy.amount.htLabel}</th>
                  <th scope="col">{copy.amount.resultVat}</th>
                  <th scope="col">{copy.amount.ttcLabel}</th>
                </tr>
              </thead>
              <tbody>
                {invoiceOutcome.result.rates.map((rate) => (
                  <tr key={rate.ratePct}>
                    <td>{percent(rate.ratePct)}</td>
                    <td className="vt-num">{money(rate.ht)}</td>
                    <td className="vt-num">{money(rate.vat)}</td>
                    <td className="vt-num">{money(rate.ttc)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rounding === "total" ? (
              <p className="vt-hint">{copy.invoice.linesNote}</p>
            ) : null}
          </>
        ) : (
          <p className="vt-error">{copy.invalid}</p>
        )}

        <div className="vt-actions">
          <button
            type="button"
            className="plan-cta"
            onClick={copySummary}
            disabled={!amountOutcome.ok}
          >
            {copied ? copy.actions.copied : copy.actions.copy}
          </button>
          <button
            type="button"
            className="plan-cta secondary"
            onClick={downloadCsv}
            disabled={!invoiceOutcome.ok}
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
    </div>
  );
}
