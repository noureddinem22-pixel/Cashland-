"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { trackFunnel } from "../../lib/funnel-client.js";
import {
  CASHFLOW_DEFAULTS,
  CASHFLOW_SCENARIOS,
  simulateCashflow,
} from "../../lib/fin-log/cashflow.js";
import { getCashflowCopy } from "../../lib/fin-log/copy.js";
import { FunnelLink } from "../funnel-tracker.js";

// Simulateur de flux financier : calcul 100 % navigateur par le moteur
// FIN-LOG réel, aucune donnée envoyée. Seul un compteur agrégé
// finlog_simulation (sans cookie ni IP, Do Not Track respecté) est émis
// à la première interaction.
const FIELDS = [
  "pilotsPerMonth",
  "conversionPercent",
  "essentiel",
  "croissance",
  "pro",
  "proofflowPerMonth",
  "monthlyCostsEur",
  "startingCashEur",
];

function toValues(scenario) {
  return {
    pilotsPerMonth: String(scenario.pilotsPerMonth),
    conversionPercent: String(scenario.conversionPercent),
    essentiel: String(scenario.tierShares.essentiel),
    croissance: String(scenario.tierShares.croissance),
    pro: String(scenario.tierShares.pro),
    proofflowPerMonth: String(scenario.proofflowPerMonth),
    monthlyCostsEur: String(scenario.monthlyCostsEur),
    startingCashEur: String(scenario.startingCashEur),
  };
}

export default function CashflowClient({ locale = "fr" }) {
  const copy = useMemo(() => getCashflowCopy(locale), [locale]);
  const [values, setValues] = useState(() => toValues(CASHFLOW_DEFAULTS));
  const tracked = useRef(false);

  const tag =
    locale === "en"
      ? "en-GB"
      : locale === "ar" || locale === "dz"
        ? "ar-DZ-u-nu-latn"
        : "fr-FR";
  const money = useMemo(
    () =>
      new Intl.NumberFormat(tag, {
        style: "currency",
        currency: "EUR",
        maximumFractionDigits: 0,
      }),
    [tag],
  );
  const number = useMemo(
    () => new Intl.NumberFormat(tag, { maximumFractionDigits: 1 }),
    [tag],
  );
  const eur = (cents) => money.format(cents / 100);

  const result = useMemo(() => {
    try {
      const parsed = Object.fromEntries(
        FIELDS.map((field) => [field, Number(String(values[field]).replace(",", "."))]),
      );
      return simulateCashflow({
        pilotsPerMonth: parsed.pilotsPerMonth,
        conversionPercent: parsed.conversionPercent,
        tierShares: {
          essentiel: parsed.essentiel,
          croissance: parsed.croissance,
          pro: parsed.pro,
        },
        proofflowPerMonth: parsed.proofflowPerMonth,
        monthlyCostsEur: parsed.monthlyCostsEur,
        startingCashEur: parsed.startingCashEur,
      });
    } catch {
      return null;
    }
  }, [values]);

  function markSimulated() {
    if (tracked.current) return;
    tracked.current = true;
    trackFunnel("finlog_simulation");
  }

  function update(field, value) {
    markSimulated();
    setValues((current) => ({ ...current, [field]: value }));
  }

  function applyScenario(id) {
    markSimulated();
    setValues(toValues(CASHFLOW_SCENARIOS[id]));
  }

  const runwayLabel = (months) =>
    months === null
      ? copy.runwayUnlimited
      : `${number.format(months)} ${copy.monthsUnit}`;

  return (
    <section className="mn-panel cf-panel" aria-labelledby="cf-title">
      <h2 id="cf-title">{copy.title}</h2>
      <p className="muted">{copy.disclaimer}</p>

      <p className="cf-scenarios-label">{copy.scenariosLabel}</p>
      <div className="mn-presets">
        {Object.keys(CASHFLOW_SCENARIOS).map((id) => (
          <button
            key={id}
            type="button"
            className="mn-preset"
            onClick={() => applyScenario(id)}
          >
            {copy.scenarios[id]}
          </button>
        ))}
      </div>

      <div className="cf-fields">
        {FIELDS.map((field) => (
          <div className="mn-field" key={field}>
            <label className="mn-label" htmlFor={`cf-${field}`}>
              {copy.fields[field]}
            </label>
            <input
              id={`cf-${field}`}
              className="mn-input"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={values[field]}
              onChange={(event) => update(field, event.target.value)}
              aria-invalid={!result}
            />
          </div>
        ))}
      </div>
      <p className="mn-hint">{copy.sharesHint}</p>
      {!result ? <p className="mn-error">{copy.invalid}</p> : null}

      {result ? (
        <>
          <h3>{copy.summaryTitle}</h3>
          <dl className="mn-tiles">
            <div className="mn-tile">
              <dt>{copy.finalCash}</dt>
              <dd data-testid="cf-final-cash">{eur(result.summary.finalCashCents)}</dd>
            </div>
            <div className="mn-tile">
              <dt>{copy.totalRevenue}</dt>
              <dd>{eur(result.totals.totalRevenueCents)}</dd>
            </div>
            <div className="mn-tile">
              <dt>{copy.totalCosts}</dt>
              <dd>{eur(result.totals.costsCents)}</dd>
            </div>
            <div className="mn-tile">
              <dt>{copy.netFlow}</dt>
              <dd>{eur(result.totals.netFlowCents)}</dd>
            </div>
            <div className="mn-tile">
              <dt>{copy.finalMrr}</dt>
              <dd data-testid="cf-final-mrr">{eur(result.summary.finalMrrCents)}</dd>
            </div>
            <div className="mn-tile">
              <dt>{copy.finalSubscribers}</dt>
              <dd>{number.format(result.summary.finalSubscribers)}</dd>
            </div>
            <div className="mn-tile">
              <dt>{copy.runway}</dt>
              <dd>{runwayLabel(result.summary.finalRunwayMonths)}</dd>
            </div>
            <div className="mn-tile">
              <dt>{copy.breakEven}</dt>
              <dd>
                {result.summary.breakEvenMonth === null
                  ? copy.breakEvenNever
                  : result.summary.breakEvenMonth}
              </dd>
            </div>
          </dl>
          {result.summary.cashExhaustedMonth !== null ? (
            <p className="mn-error">
              {copy.exhausted} {result.summary.cashExhaustedMonth}
            </p>
          ) : null}

          <h3>{copy.tableTitle}</h3>
          <div className="cf-table-wrap">
            <table className="cf-table">
              <thead>
                <tr>
                  <th scope="col">{copy.columns.month}</th>
                  <th scope="col">{copy.columns.pilots}</th>
                  <th scope="col">{copy.columns.subscriptions}</th>
                  <th scope="col">{copy.columns.proofflow}</th>
                  <th scope="col">{copy.columns.costs}</th>
                  <th scope="col">{copy.columns.net}</th>
                  <th scope="col">{copy.columns.cash}</th>
                  <th scope="col">{copy.columns.runway}</th>
                </tr>
              </thead>
              <tbody>
                {result.months.map((row) => (
                  <tr key={row.month}>
                    <th scope="row">{row.month}</th>
                    <td>{eur(row.pilotRevenueCents)}</td>
                    <td>{eur(row.subscriptionRevenueCents)}</td>
                    <td>{eur(row.proofflowRevenueCents)}</td>
                    <td>{eur(row.costsCents)}</td>
                    <td>{eur(row.netFlowCents)}</td>
                    <td>{eur(row.cashCents)}</td>
                    <td>
                      {row.runwayMonths === null ? "—" : number.format(row.runwayMonths)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <details className="mn-assumptions">
            <summary>{copy.assumptionsTitle}</summary>
            <ul>
              {copy.assumptions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </details>
        </>
      ) : null}

      <div className="marketing-cta-row">
        <FunnelLink
          event="finlog_quote_click"
          className="plan-cta"
          href="/services#devis"
        >
          {copy.quoteCta}
        </FunnelLink>
        <Link className="plan-cta secondary" href="/tarifs-commerce-guardian">
          {copy.tariffsCta}
        </Link>
      </div>
    </section>
  );
}
