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
import { buildBadge, getBadgeCopy } from "../../lib/commerce-guardian/badge.js";

const SEVERITY_ORDER = ["critical", "major", "minor"];

// Messages d'erreur CSV localisés ES/PT (le parseur renvoie un code stable ;
// FR/EN/AR conservent le message du parseur, comportement inchangé).
const CSV_ERRORS = {
  es: {
    CSV_TOO_LARGE: "Archivo demasiado grande (20 MB como máximo).",
    CSV_EMPTY: "El archivo está vacío.",
    CSV_NO_ROWS: "No se encontró ninguna fila de producto.",
    CSV_TOO_MANY_ROWS: "Demasiadas filas (50 000 como máximo).",
    CSV_MISSING_COLUMNS:
      "Columnas no reconocidas: se espera una exportación CSV de catálogo (Shopify o hoja de cálculo) con título y SKU.",
    CSV_NO_PRODUCTS: "Ningún producto utilizable en el archivo.",
  },
  pt: {
    CSV_TOO_LARGE: "Ficheiro demasiado grande (20 MB no máximo).",
    CSV_EMPTY: "O ficheiro está vazio.",
    CSV_NO_ROWS: "Nenhuma linha de produto encontrada.",
    CSV_TOO_MANY_ROWS: "Demasiadas linhas (50 000 no máximo).",
    CSV_MISSING_COLUMNS:
      "Colunas não reconhecidas: espera-se uma exportação CSV de catálogo (Shopify ou folha de cálculo) com título e SKU.",
    CSV_NO_PRODUCTS: "Nenhum produto utilizável no ficheiro.",
  },
};

export default function GuardianClient({ locale = "fr" }) {
  const copy = useMemo(() => getGuardianCopy(locale), [locale]);
  const badgeCopy = useMemo(() => getBadgeCopy(locale), [locale]);
  const [report, setReport] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all");
  const [shareCopied, setShareCopied] = useState(false);
  const [isSample, setIsSample] = useState(false);
  const [badgeCopied, setBadgeCopied] = useState(false);
  const viewSent = useRef(false);

  useEffect(() => {
    if (viewSent.current) return;
    viewSent.current = true;
    trackFunnel("guardian_view");
  }, []);

  function runAnalysis(text, sample = false) {
    trackFunnel("csv_import_started");
    const parsed = parseCatalogueCsv(text);
    if (!parsed.ok) {
      setError(CSV_ERRORS[locale]?.[parsed.code] || parsed.message);
      setReport(null);
      setMeta(null);
      return;
    }
    setError(null);
    setMeta(parsed);
    setIsSample(sample);
    setBadgeCopied(false);
    setReport(analyzeCatalogue(parsed.products, { locale }));
    trackFunnel("report_generated");
    setFilter("all");
  }

  async function shareExample() {
    const exampleHref =
        locale === "es" || locale === "pt"
          ? `/${locale}/commerce-guardian#exemple-rapport`
          : EXAMPLE_REPORT_HREF;
      const url = `${window.location.origin}${exampleHref}`;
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
          <button type="button" className="plan-cta secondary" onClick={() => runAnalysis(SAMPLE_CSV, true)}>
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

          <h3>{badgeCopy.generateTitle}</h3>
          {isSample ? (
            <p className="muted">{badgeCopy.sampleNote}</p>
          ) : (
            <BadgePanel
              report={report}
              locale={locale}
              badgeCopy={badgeCopy}
              copied={badgeCopied}
              onCopied={() => setBadgeCopied(true)}
              download={download}
            />
          )}
        </div>
      ) : null}
    </section>
  );
}

// Badge DAHKA Score : généré ici, dans le navigateur, depuis le rapport réel
// de l'utilisateur. Aucune donnée catalogue n'est envoyée ; le code copiable
// ne contient que le score, la date et le lien de vérification public.
function BadgePanel({ report, locale, badgeCopy, copied, onCopied, download }) {
  const badge = buildBadge({
    score: report.score,
    label: report.label,
    locale,
    origin: window.location.origin,
  });
  if (!badge.ok) return null;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(badge.html);
      onCopied();
      trackFunnel("badge_copied");
    } catch {
      // Presse-papiers indisponible : le code reste sélectionnable ci-dessous.
    }
  }

  return (
    <div>
      <p className="muted">{badgeCopy.generateLead}</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG data-URI généré dans le navigateur. */}
      <img dir="ltr" src={badge.imgSrc} alt={badge.altText} width={320} height={96} />
      <label htmlFor="guardian-badge-code">{badgeCopy.copyCode}</label>
      <textarea
        id="guardian-badge-code"
        readOnly
        rows={4}
        dir="ltr"
        value={badge.html}
        onFocus={(event) => event.target.select()}
      />
      <div className="marketing-cta-row">
        <button type="button" className="plan-cta secondary" onClick={copyCode}>
          {copied ? badgeCopy.copied : badgeCopy.copyCode}
        </button>
        <button
          type="button"
          className="plan-cta secondary"
          onClick={() => {
            download("badge-dahka-score.svg", badge.svg, "image/svg+xml");
            trackFunnel("badge_downloaded");
          }}
        >
          {badgeCopy.downloadSvg}
        </button>
        <a className="plan-cta secondary" href="/badge-dahka-score">
          {badgeCopy.honestTitle}
        </a>
      </div>
    </div>
  );
}
