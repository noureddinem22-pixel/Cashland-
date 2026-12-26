"use client";

import { useEffect, useMemo, useState } from "react";
import { trackEvent } from "../../lib/analytics-client.js";
import { getNexusCopy } from "../../lib/nexus/copy.js";
import {
  NEXUS_DEFAULTS,
  NEXUS_TIMELINES,
  buildNexusCsv,
  calculateNexus,
} from "../../lib/nexus/engine.js";

const BREAKDOWN_KEYS = ["size", "budget", "timeline", "need", "greenfield"];

function initialForm() {
  return {
    company: NEXUS_DEFAULTS.company,
    employees: String(NEXUS_DEFAULTS.employees),
    budgetEur: String(NEXUS_DEFAULTS.budgetEur),
    timeline: NEXUS_DEFAULTS.timeline,
    need: NEXUS_DEFAULTS.need,
    existingTool: NEXUS_DEFAULTS.existingTool,
  };
}

export default function NexusClient({ locale = "fr" }) {
  const copy = useMemo(() => getNexusCopy(locale), [locale]);
  const [form, setForm] = useState(initialForm);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    trackEvent("app_view", { app: "nexus-business-ai", category: "business" });
  }, []);

  const outcome = useMemo(() => calculateNexus(form), [form]);

  const errors = useMemo(() => {
    const map = {};
    if (!outcome.ok) {
      for (const error of outcome.errors) {
        if (!map[error.field]) map[error.field] = error.code;
      }
    }
    return map;
  }, [outcome]);

  const result = outcome.ok ? outcome.result : null;

  function update(field, value) {
    setCopied(false);
    setForm((current) => ({ ...current, [field]: value }));
  }

  function reset() {
    setCopied(false);
    setForm(initialForm());
  }

  function fieldError(field) {
    const code = errors[field];
    return code ? copy.errors[code] || copy.errors.generic : "";
  }

  function summaryText() {
    if (!result) return "";
    const parts = [
      `${copy.summary.title} · ${result.company}`,
      `${copy.summary.score}: ${result.score}/100 · ${copy.summary.tier} ${result.tier} (${copy.tiers[result.tier]})`,
      `${copy.summary.plan}: ${copy.plans[result.recommendedPlan]}`,
      `${copy.summary.nextAction}: ${copy.nextActions[result.nextActionCode]}`,
    ];
    if (result.matchedSignals.length) {
      parts.push(
        `${copy.results.signals}: ${result.matchedSignals
          .map((signal) => copy.signals[signal] || signal)
          .join(", ")}`,
      );
    }
    if (result.riskCodes.length) {
      parts.push(
        `${copy.results.risks}: ${result.riskCodes
          .map((code) => copy.riskCodes[code])
          .join(" ")}`,
      );
    }
    if (result.questionCodes.length) {
      parts.push(
        `${copy.results.questions}: ${result.questionCodes
          .map((code) => copy.questions[code])
          .join(" ")}`,
      );
    }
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
    if (!result) return;
    const csv = buildNexusCsv(result);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `nexus-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    trackEvent("app_export", {
      app: "nexus-business-ai",
      category: "business",
      format: "csv",
      status: "ok",
    });
  }

  return (
    <div className="vt-wrap">
      <section className="vt-card" aria-labelledby="nx-form-title">
        <h2 id="nx-form-title">{copy.form.title}</h2>
        <p className="vt-hint">{copy.form.hint}</p>

        <div className="nx-grid">
          <div className="rs-param">
            <label className="vt-label" htmlFor="nx-company">
              {copy.form.company}
            </label>
            <input
              id="nx-company"
              className="vt-input"
              type="text"
              autoComplete="off"
              placeholder={copy.form.companyPlaceholder}
              value={form.company}
              onChange={(event) => update("company", event.target.value)}
              aria-invalid={Boolean(errors.company)}
            />
            {fieldError("company") ? (
              <p className="vt-error">{fieldError("company")}</p>
            ) : null}
          </div>

          <div className="rs-param">
            <label className="vt-label" htmlFor="nx-employees">
              {copy.form.employees}
            </label>
            <input
              id="nx-employees"
              className="vt-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={form.employees}
              onChange={(event) => update("employees", event.target.value)}
              aria-invalid={Boolean(errors.employees)}
              aria-describedby="nx-employees-hint"
            />
            <p className="vt-hint" id="nx-employees-hint">
              {copy.form.employeesHint}
            </p>
            {fieldError("employees") ? (
              <p className="vt-error">{fieldError("employees")}</p>
            ) : null}
          </div>

          <div className="rs-param">
            <label className="vt-label" htmlFor="nx-budget">
              {copy.form.budget}
            </label>
            <input
              id="nx-budget"
              className="vt-input"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={form.budgetEur}
              onChange={(event) => update("budgetEur", event.target.value)}
              aria-invalid={Boolean(errors.budgetEur)}
              aria-describedby="nx-budget-hint"
            />
            <p className="vt-hint" id="nx-budget-hint">
              {copy.form.budgetHint}
            </p>
            {fieldError("budgetEur") ? (
              <p className="vt-error">{fieldError("budgetEur")}</p>
            ) : null}
          </div>

          <div className="rs-param">
            <label className="vt-label" htmlFor="nx-tool">
              {copy.form.existingTool}
            </label>
            <input
              id="nx-tool"
              className="vt-input"
              type="text"
              autoComplete="off"
              placeholder={copy.form.existingToolPlaceholder}
              value={form.existingTool}
              onChange={(event) => update("existingTool", event.target.value)}
              aria-invalid={Boolean(errors.existingTool)}
              aria-describedby="nx-tool-hint"
            />
            <p className="vt-hint" id="nx-tool-hint">
              {copy.form.existingToolHint}
            </p>
            {fieldError("existingTool") ? (
              <p className="vt-error">{fieldError("existingTool")}</p>
            ) : null}
          </div>
        </div>

        <div className="vt-row">
          <span className="vt-label">{copy.form.timeline}</span>
          <div className="vt-chips" role="group" aria-label={copy.form.timeline}>
            {NEXUS_TIMELINES.map((timeline) => (
              <button
                key={timeline}
                type="button"
                className={`vt-chip${form.timeline === timeline ? " active" : ""}`}
                aria-pressed={form.timeline === timeline}
                onClick={() => update("timeline", timeline)}
              >
                {copy.form.timelineOptions[timeline]}
              </button>
            ))}
          </div>
        </div>

        <div className="vt-row">
          <label className="vt-label" htmlFor="nx-need">
            {copy.form.need}
          </label>
          <textarea
            id="nx-need"
            className="vt-input nx-need"
            rows={3}
            value={form.need}
            onChange={(event) => update("need", event.target.value)}
            aria-invalid={Boolean(errors.need)}
            aria-describedby="nx-need-hint"
            placeholder={copy.form.needPlaceholder}
          />
          <p className="vt-hint" id="nx-need-hint">
            {copy.form.needHint}
          </p>
          {fieldError("need") ? (
            <p className="vt-error">{fieldError("need")}</p>
          ) : null}
        </div>
      </section>

      <section
        className="vt-card"
        aria-labelledby="nx-result-title"
        aria-live="polite"
      >
        <h2 id="nx-result-title">{copy.results.title}</h2>

        {!result ? (
          <p className="vt-hint">{copy.results.empty}</p>
        ) : (
          <>
            <div className="nx-score-row">
              <div className={`nx-score nx-tier-${result.tier}`}>
                <span className="nx-score-value" data-testid="nx-score">
                  {result.score}
                </span>
                <span className="nx-score-total">/100</span>
              </div>
              <div className="nx-score-meta">
                <p className="nx-tier">
                  <span className={`nx-tier-badge nx-tier-${result.tier}`}>
                    {copy.results.tier} {result.tier}
                  </span>{" "}
                  {copy.tiers[result.tier]}
                </p>
                <p className="vt-hint">
                  {copy.results.plan}: <strong>{copy.plans[result.recommendedPlan]}</strong>
                </p>
                <p className="vt-hint">
                  {copy.results.nextAction}:{" "}
                  <strong data-testid="nx-next-action">
                    {copy.nextActions[result.nextActionCode]}
                  </strong>
                </p>
              </div>
            </div>

            <div className="nx-bar" aria-hidden="true">
              <span
                className={`nx-bar-fill nx-tier-${result.tier}`}
                style={{ width: `${result.score}%` }}
              />
            </div>

            <h3>{copy.results.breakdown}</h3>
            <div className="vt-scroll">
              <table className="vt-table nx-table">
                <thead>
                  <tr>
                    <th scope="col">{copy.results.criterion}</th>
                    <th scope="col">{copy.results.points}</th>
                    <th scope="col">{copy.results.maximum}</th>
                  </tr>
                </thead>
                <tbody>
                  {BREAKDOWN_KEYS.map((key) => (
                    <tr key={key}>
                      <th scope="row">{copy.criteria[key]}</th>
                      <td className="vt-num">{result.breakdown[key]}</td>
                      <td className="vt-num">{result.breakdownMax[key]}</td>
                    </tr>
                  ))}
                  <tr>
                    <th scope="row">{copy.results.total}</th>
                    <td className="vt-num" data-testid="nx-total">
                      {result.score}
                    </td>
                    <td className="vt-num">{result.totalPossible}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3>{copy.results.signals}</h3>
            {result.matchedSignals.length ? (
              <ul className="nx-chips">
                {result.matchedSignals.map((signal) => (
                  <li key={signal}>{copy.signals[signal] || signal}</li>
                ))}
              </ul>
            ) : (
              <p className="vt-hint">{copy.results.signalsEmpty}</p>
            )}

            <h3>{copy.results.risks}</h3>
            {result.riskCodes.length ? (
              <ul className="rs-flags">
                {result.riskCodes.map((code) => (
                  <li key={code} className="rs-flag">
                    {copy.riskCodes[code]}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="vt-hint">{copy.results.risksEmpty}</p>
            )}

            <h3>{copy.results.questions}</h3>
            {result.questionCodes.length ? (
              <ol className="nx-questions">
                {result.questionCodes.map((code) => (
                  <li key={code}>{copy.questions[code]}</li>
                ))}
              </ol>
            ) : (
              <p className="vt-hint">{copy.results.questionsEmpty}</p>
            )}

            <div className="vt-actions">
              <button type="button" className="plan-cta" onClick={copySummary}>
                {copied ? copy.actions.copied : copy.actions.copy}
              </button>
              <button
                type="button"
                className="plan-cta secondary"
                onClick={downloadCsv}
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
          </>
        )}
      </section>

      <section className="vt-card" aria-labelledby="nx-formula-title">
        <h2 id="nx-formula-title">{copy.formulaTitle}</h2>
        <p className="vt-hint">{copy.formula}</p>
        <h3>{copy.privacyTitle}</h3>
        <p className="vt-hint">{copy.privacy}</p>
        <p className="vt-disclaimer">{copy.disclaimer}</p>
      </section>
    </div>
  );
}
