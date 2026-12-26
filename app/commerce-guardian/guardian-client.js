"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { trackFunnel } from "../../lib/funnel-client.js";
import { analyzeCatalogue } from "../../lib/commerce-guardian/engine.js";
import { CSV_TEMPLATE, parseCatalogueCsv } from "../../lib/commerce-guardian/csv.js";
import { getGuardianCopy } from "../../lib/commerce-guardian/copy.js";
import {
  EXAMPLE_REPORT_HREF,
  PILOT_HREF,
  SAMPLE_CSV,
} from "../../lib/commerce-guardian/example.js";

const SEVERITY_ORDER = ["critical", "major", "minor"];

export default function GuardianClient({ locale = "fr" }) {
  const copy = useMemo(() => getGuardianCopy(locale), [locale]);
  const [report, setReport] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");
  const [shareCopied, setShareCopied] = useState(false);
  const viewSent = useRef(false);

  useEffect(() => {
    if (viewSent.current) return;
    viewSent.current = true;
    trackFunnel("guardian_view");
  }, []);

  function runAnalysis(text) {
    trackFunnel("csv_import_started");
    const parsed = parseCatalogueCsv(text);
    if (!parsed.ok) {
      setError(parsed.message);
      setReport(null);
      setMeta(null);
      return;
    }
    setError(null);
    setMeta(parsed);
    setReport(analyzeCatalogue(parsed.products, { locale }));
    trackFunnel("report_generated");
    setFilter("all");
  }

  async function shareExample() {
    const url = `${window.location.origin}${EXAMPLE_REPORT_HREF}`;
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
    } catch {
      window.location.hash = "exemple-rapport";
    }
  }

  async function onFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    runAnalysis(await file.text());
  }

  function download(name, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  }

  const visibleFindings = report
    ? report.findings.filter((finding) => filter === "all" || finding.severity === filter)
    : [];

  return (
    <section aria-label={copy.scoreTitle}>
      <div className="mn-panel">
        <label htmlFor="guardian-csv">{copy.uploadLabel}</label>
        <input id="guardian-csv" type="file" accept=".csv,text/csv" onChange={onFile} />
        <div className="marketing-cta-row">
          <button type="button" className="plan-cta secondary" onClick={() => runAnalysis(SAMPLE_CSV)}>
            {copy.sampleButton}
          </button>
          <button
            type="button"
            className="plan-cta secondary"
            onClick={() => download("commerce-guardian-modele.csv", CSV_TEMPLATE, "text/csv")}
          >
            {copy.templateButton}
          </button>
          <button type="button" className="plan-cta secondary" onClick={shareExample}>
            {shareCopied ? copy.shareCopied : copy.shareExample}
          </button>
        </div>
        <p className="muted">{copy.privacy}</p>
        {error ? <p role="alert">{error}</p> : null}
      </div>

      {report ? (
        <div className="mn-panel">
          <h2>
            {copy.scoreTitle} : {report.score}/100 — {report.label}
          </h2>
          <p>
            {report.analyzedProducts} {copy.analyzed}
            {report.skippedDrafts > 0 ? ` · ${report.skippedDrafts} ${copy.draftsSkipped}` : ""}
            {meta?.rowsRejected > 0 ? ` · ${meta.rowsRejected} ${copy.rowsRejected}` : ""}
          </p>
          <p>
            {copy.critical} : {report.counts.critical} · {copy.major} : {report.counts.major} ·{" "}
            {copy.minor} : {report.counts.minor}
          </p>

          {report.topFixes.length > 0 ? (
            <>
              <h3>{copy.topFixes}</h3>
              <ol>
                {report.topFixes.map((rule) => (
                  <li key={rule.ruleId}>
                    <strong>
                      {rule.ruleId} — {rule.name}
                    </strong>{" "}
                    ({rule.affectedProducts}) : {rule.action}
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <p>{copy.healthy}</p>
          )}

          <div className="marketing-cta-row" role="group" aria-label={copy.findings}>
            {["all", ...SEVERITY_ORDER].map((severity) => (
              <button
                key={severity}
                type="button"
                className="plan-cta secondary"
                aria-pressed={filter === severity}
                onClick={() => setFilter(severity)}
              >
                {severity === "all" ? copy.filterAll : copy[severity]}
              </button>
            ))}
          </div>

          <h3>
            {copy.findings} ({visibleFindings.length})
          </h3>
          <ul>
            {visibleFindings.map((finding, index) => (
              <li key={`${finding.ruleId}-${finding.productTitle}-${index}`}>
                <strong>
                  [{finding.ruleId}] {finding.productTitle}
                  {finding.sku ? ` · ${finding.sku}` : ""}
                </strong>
                <br />
                {finding.message}
                <br />
                <em>
                  {copy.actionLabel} : {finding.action}
                </em>
              </li>
            ))}
          </ul>

          <p className="muted">{copy.howScore}</p>
          <div className="marketing-cta-row">
            <button
              type="button"
              className="plan-cta secondary"
              onClick={() =>
                download(
                  "commerce-guardian-rapport.json",
                  JSON.stringify(report, null, 2),
                  "application/json",
                )
              }
            >
              {copy.exportJson}
            </button>
            <button type="button" className="plan-cta secondary" onClick={() => window.print()}>
              {copy.printReport}
            </button>
            <a
              className="plan-cta"
              href={PILOT_HREF}
              onClick={() => trackFunnel("pilot_click")}
            >
              {copy.pilotCta}
            </a>
          </div>
          <p className="muted">{copy.pilotDetail}</p>
        </div>
      ) : null}
    </section>
  );
}
