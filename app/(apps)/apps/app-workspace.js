"use client";

import { useEffect, useState } from "react";
import { trackEvent } from "../../../lib/analytics-client.js";

function initialValues(fields) {
  return Object.fromEntries(
    fields.map((field) => [
      field.name,
      field.type === "json"
        ? JSON.stringify(field.defaultValue, null, 2)
        : String(field.defaultValue ?? ""),
    ]),
  );
}

function readInput(app, values) {
  const input = {};
  for (const field of app.fields) {
    const raw = values[field.name];
    if (field.type === "json") {
      input[field.name] = JSON.parse(raw);
    } else if (field.type === "number") {
      input[field.name] = Number(raw);
    } else {
      input[field.name] = raw;
    }
  }
  return input;
}

export default function AppWorkspace({ app, copy, locale = "fr" }) {
  const [values, setValues] = useState(() => initialValues(app.fields));
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiProvider, setAiProvider] = useState("");
  const [aiError, setAiError] = useState("");

  useEffect(() => {
    trackEvent("app_view", { app: app.slug, category: app.category });
  }, [app.slug, app.category]);

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setResult(null);

    let input;
    try {
      input = readInput(app, values);
    } catch {
      setError(copy.invalidInput);
      trackEvent("app_run", {
        app: app.slug,
        category: app.category,
        status: "invalid",
      });
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/apps", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ app: app.slug, input }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(payload?.error || copy.error);
        trackEvent("app_run", {
          app: app.slug,
          category: app.category,
          status: "error",
        });
        return;
      }
      setResult(payload?.result ?? null);
      trackEvent("app_run", {
        app: app.slug,
        category: app.category,
        status: "ok",
      });
    } catch {
      setError(copy.error);
      trackEvent("app_run", {
        app: app.slug,
        category: app.category,
        status: "error",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleAskAi(event) {
    event.preventDefault();
    setAiError("");
    setAiAnswer("");
    setAiProvider("");

    let input;
    try {
      input = readInput(app, values);
    } catch {
      setAiError(copy.invalidInput);
      return;
    }

    const trimmed = question.trim();
    if (!trimmed) {
      setAiError(copy.aiQuestionRequired);
      return;
    }

    setAiBusy(true);
    try {
      const response = await fetch("/api/apps/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          app: app.slug,
          input,
          question: trimmed,
          locale,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setAiError(payload?.error || copy.aiUnavailable);
        return;
      }
      setAiAnswer(payload?.answer || "");
      setAiProvider(payload?.provider || "");
      if (payload?.deterministic) setResult(payload.deterministic);
    } catch {
      setAiError(copy.aiUnavailable);
    } finally {
      setAiBusy(false);
    }
  }

  async function handleExport(format) {
    setError("");
    let input;
    try {
      input = readInput(app, values);
    } catch {
      setError(copy.invalidInput);
      trackEvent("app_export", {
        app: app.slug,
        category: app.category,
        format,
        status: "invalid",
      });
      return;
    }

    setExporting(format);
    try {
      const response = await fetch("/api/apps/export", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ app: app.slug, input, format }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        setError(payload?.error || copy.exportError);
        trackEvent("app_export", {
          app: app.slug,
          category: app.category,
          format,
          status: "error",
        });
        return;
      }

      const blob = await response.blob();
      const disposition = response.headers.get("content-disposition") || "";
      const match = /filename="([^"]+)"/.exec(disposition);
      const filename = match?.[1] || `dahka-${app.slug}.${format}`;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      trackEvent("app_export", {
        app: app.slug,
        category: app.category,
        format,
        status: "ok",
      });
    } catch {
      setError(copy.exportError);
      trackEvent("app_export", {
        app: app.slug,
        category: app.category,
        format,
        status: "error",
      });
    } finally {
      setExporting("");
    }
  }

  return (
    <section className="app-workspace">
      <form className="app-form" onSubmit={handleSubmit}>
        {app.fields.map((field) => (
          <label className="app-field" key={field.name}>
            <span>{copy.fields[field.name]}</span>
            {field.type === "textarea" || field.type === "json" ? (
              <textarea
                rows={field.type === "json" ? 7 : 4}
                value={values[field.name]}
                onChange={(event) => update(field.name, event.target.value)}
                spellCheck={false}
              />
            ) : field.type === "select" ? (
              <select
                value={values[field.name]}
                onChange={(event) => update(field.name, event.target.value)}
              >
                {field.options.map((option) => (
                  <option key={option} value={option}>
                    {copy.options[option] || option}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={field.type === "number" ? "number" : "text"}
                min={field.min}
                max={field.max}
                value={values[field.name]}
                onChange={(event) => update(field.name, event.target.value)}
              />
            )}
            {field.type === "json" ? (
              <small className="app-hint">{copy.fieldsHint}</small>
            ) : null}
          </label>
        ))}
        <button className="plan-cta" type="submit" disabled={busy}>
          {busy ? copy.running : copy.run}
        </button>
      </form>

      {error ? (
        <p className="app-error" role="alert">
          {error}
        </p>
      ) : null}

      {result ? (
        <section className="app-result-block">
          <h2>{copy.result}</h2>
          <p className="app-hint">{copy.resultHint}</p>
          {result.replyDraft ? (
            <section className="app-draft" aria-label={copy.draftTitle}>
              <h3>{copy.draftTitle}</h3>
              <p
                className="app-draft-text"
                dir={result.replyDraft.direction || "ltr"}
                lang={result.replyDraft.language || undefined}
              >
                {result.replyDraft.text}
              </p>
              <p className="app-hint">{copy.draftTemplateNote}</p>
              {result.replyDraft.requiresHumanReview ? (
                <p className="app-draft-review" role="alert">
                  {copy.draftHumanReview}
                </p>
              ) : null}
            </section>
          ) : null}
          <pre className="app-result">{JSON.stringify(result, null, 2)}</pre>
          <div className="app-export-actions">
            <button
              type="button"
              className="app-export"
              disabled={Boolean(exporting)}
              onClick={() => handleExport("json")}
            >
              {exporting === "json" ? copy.exporting : copy.downloadJson}
            </button>
            <button
              type="button"
              className="app-export"
              disabled={Boolean(exporting)}
              onClick={() => handleExport("csv")}
            >
              {exporting === "csv" ? copy.exporting : copy.downloadCsv}
            </button>
          </div>
        </section>
      ) : null}

      <section className="app-ai" aria-label={copy.aiTitle}>
        <h2>{copy.aiTitle}</h2>
        <p className="app-hint">{copy.aiHint}</p>
        <form className="app-ai-form" onSubmit={handleAskAi}>
          <label className="app-field">
            <span>{copy.aiQuestion}</span>
            <textarea
              rows={3}
              maxLength={500}
              value={question}
              placeholder={copy.aiPlaceholder}
              onChange={(event) => setQuestion(event.target.value)}
            />
          </label>
          <button className="plan-cta secondary" type="submit" disabled={aiBusy}>
            {aiBusy ? copy.aiAsking : copy.aiAsk}
          </button>
        </form>
        {aiError ? (
          <p className="app-error" role="alert">
            {aiError}
          </p>
        ) : null}
        {aiAnswer ? (
          <section className="app-draft" aria-label={copy.aiAnswerTitle}>
            <h3>{copy.aiAnswerTitle}</h3>
            <p className="app-draft-text" dir="auto">
              {aiAnswer}
            </p>
            {aiProvider ? (
              <p className="app-hint">
                {copy.aiProviderLabel}: {aiProvider}
              </p>
            ) : null}
            <p className="app-hint">{copy.aiAnswerNote}</p>
          </section>
        ) : null}
      </section>
    </section>
  );
}
