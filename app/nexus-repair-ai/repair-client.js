"use client";

import { useEffect, useMemo, useState } from "react";
import { trackEvent } from "../../lib/analytics-client.js";
import { diagnose } from "../../lib/repair/engine.js";
import {
  REPAIR_DEFAULTS,
  REPAIR_DEVICES,
  REPAIR_PRIOR_REPAIRS,
  REPAIR_URGENCIES,
  getRepairCopy,
} from "../../lib/repair/copy.js";

function initialForm() {
  return { ...REPAIR_DEFAULTS, ageMonths: String(REPAIR_DEFAULTS.ageMonths) };
}

export default function RepairClient({ locale = "fr" }) {
  const copy = useMemo(() => getRepairCopy(locale), [locale]);
  const [form, setForm] = useState(initialForm);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    trackEvent("app_view", { app: "nexus-repair-ai", category: "support" });
  }, []);

  const outcome = useMemo(() => {
    const symptom = form.symptom.trim();
    const ageMonths = Number(form.ageMonths);
    const errors = {};
    if (!symptom || symptom.length > 1000) errors.symptom = copy.errors.symptom;
    if (
      form.ageMonths.trim() === "" ||
      !Number.isInteger(ageMonths) ||
      ageMonths < 0 ||
      ageMonths > 240
    ) {
      errors.ageMonths = copy.errors.ageMonths;
    }
    if (Object.keys(errors).length > 0) return { errors, result: null };
    try {
      return {
        errors,
        result: diagnose({
          device: form.device,
          symptom,
          ageMonths,
          priorRepair: form.priorRepair,
          urgency: form.urgency,
          locale,
        }),
      };
    } catch {
      return { errors: { generic: copy.errors.generic }, result: null };
    }
  }, [form, copy, locale]);

  const result = outcome.result;

  function update(field, value) {
    setCopied(false);
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function copySummary() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.technicianSummary);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="vt-wrap">
      <section className="vt-card" aria-labelledby="rp-form-title">
        <h2 id="rp-form-title">{copy.form.title}</h2>
        <p className="vt-hint">{copy.form.hint}</p>
        <div className="nx-grid">
          <div className="rs-param">
            <label className="vt-label" htmlFor="rp-device">
              {copy.form.device}
            </label>
            <select
              id="rp-device"
              className="vt-select"
              value={form.device}
              onChange={(event) => update("device", event.target.value)}
            >
              {REPAIR_DEVICES.map((device) => (
                <option key={device} value={device}>
                  {copy.form.deviceOptions[device]}
                </option>
              ))}
            </select>
          </div>
          <div className="rs-param">
            <label className="vt-label" htmlFor="rp-age">
              {copy.form.ageMonths}
            </label>
            <input
              id="rp-age"
              className="vt-input"
              inputMode="numeric"
              value={form.ageMonths}
              aria-invalid={Boolean(outcome.errors.ageMonths)}
              aria-describedby="rp-age-hint"
              onChange={(event) => update("ageMonths", event.target.value)}
            />
            <p className="vt-hint" id="rp-age-hint">
              {copy.form.ageHint}
            </p>
            {outcome.errors.ageMonths ? (
              <p className="vt-error">{outcome.errors.ageMonths}</p>
            ) : null}
          </div>
          <div className="rs-param">
            <label className="vt-label" htmlFor="rp-prior">
              {copy.form.priorRepair}
            </label>
            <select
              id="rp-prior"
              className="vt-select"
              value={form.priorRepair}
              onChange={(event) => update("priorRepair", event.target.value)}
            >
              {REPAIR_PRIOR_REPAIRS.map((value) => (
                <option key={value} value={value}>
                  {copy.form.priorOptions[value]}
                </option>
              ))}
            </select>
          </div>
          <div className="rs-param">
            <label className="vt-label" htmlFor="rp-urgency">
              {copy.form.urgency}
            </label>
            <select
              id="rp-urgency"
              className="vt-select"
              value={form.urgency}
              onChange={(event) => update("urgency", event.target.value)}
            >
              {REPAIR_URGENCIES.map((value) => (
                <option key={value} value={value}>
                  {copy.form.urgencyOptions[value]}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="vt-row">
          <label className="vt-label" htmlFor="rp-symptom">
            {copy.form.symptom}
          </label>
          <textarea
            id="rp-symptom"
            className="vt-input nx-need"
            rows={3}
            value={form.symptom}
            placeholder={copy.form.symptomPlaceholder}
            aria-invalid={Boolean(outcome.errors.symptom)}
            aria-describedby="rp-symptom-hint"
            onChange={(event) => update("symptom", event.target.value)}
          />
          <p className="vt-hint" id="rp-symptom-hint">
            {copy.form.symptomHint}
          </p>
          {outcome.errors.symptom ? (
            <p className="vt-error">{outcome.errors.symptom}</p>
          ) : null}
        </div>
        <div className="vt-actions">
          <button
            type="button"
            className="vt-chip"
            onClick={() => setForm(initialForm())}
          >
            {copy.actions.reset}
          </button>
        </div>
      </section>

      <section className="vt-card" aria-labelledby="rp-result-title" aria-live="polite">
        <h2 id="rp-result-title">{copy.results.title}</h2>
        {result ? (
          <>
            {result.safety ? (
              <p className="vt-error" data-testid="rp-safety" role="alert">
                {copy.results.safety}
              </p>
            ) : null}
            <dl className="vt-tiles">
              <div className="vt-tile">
                <dt>{copy.results.cause}</dt>
                <dd data-testid="rp-cause">{result.probableCause}</dd>
              </div>
              <div className="vt-tile">
                <dt>{copy.results.severity}</dt>
                <dd data-testid="rp-severity">
                  {copy.results.severityLabels[result.severity]}
                </dd>
              </div>
              <div className="vt-tile">
                <dt>{copy.results.estimated}</dt>
                <dd data-testid="rp-estimated">{result.estimatedMinutes}</dd>
              </div>
            </dl>
            <p data-testid="rp-escalate">
              {result.escalate ? copy.results.escalate : copy.results.noEscalate}
            </p>
            {result.warrantyRisk ? <p>{copy.results.warrantyRisk}</p> : null}
            {!result.matched ? <p>{copy.results.unmatched}</p> : null}
            <h3>{copy.results.steps}</h3>
            <ol>
              {result.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <h3>{copy.results.secondary}</h3>
            {result.secondaryCauses.length > 0 ? (
              <ul>
                {result.secondaryCauses.map((cause) => (
                  <li key={cause}>{cause}</li>
                ))}
              </ul>
            ) : (
              <p>{copy.results.secondaryEmpty}</p>
            )}
            {result.reasons.length > 0 ? (
              <>
                <h3>{copy.results.reasons}</h3>
                <ul>
                  {result.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </>
            ) : null}
            <h3>{copy.results.intake}</h3>
            <dl className="vt-tiles">
              <div className="vt-tile">
                <dt>{copy.results.triageCode}</dt>
                <dd data-testid="rp-code">{result.triageCode}</dd>
              </div>
              <div className="vt-tile">
                <dt>{copy.results.queuePriority}</dt>
                <dd data-testid="rp-priority">{result.queuePriority}</dd>
              </div>
              <div className="vt-tile">
                <dt>{copy.results.dataRisk}</dt>
                <dd data-testid="rp-data-risk">
                  {copy.results.dataRiskLabels[result.dataRisk]}
                </dd>
              </div>
            </dl>
            <ul>
              {result.intakeChecklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <h3>{copy.results.technicianSummary}</h3>
            <pre data-testid="rp-summary">{result.technicianSummary}</pre>
            <div className="vt-actions">
              <button type="button" className="vt-chip" onClick={copySummary}>
                {copied ? copy.results.copied : copy.results.copySummary}
              </button>
            </div>
          </>
        ) : (
          <p className="vt-hint">{copy.results.empty}</p>
        )}
      </section>

      <section className="vt-card" aria-labelledby="rp-rules-title">
        <h2 id="rp-rules-title">{copy.rulesTitle}</h2>
        <p>{copy.rules}</p>
        <h3>{copy.privacyTitle}</h3>
        <p>{copy.privacy}</p>
        <p className="vt-disclaimer">{copy.disclaimer}</p>
      </section>
    </div>
  );
}
