"use client";

import { useState } from "react";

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

export default function AppWorkspace({ app, copy }) {
  const [values, setValues] = useState(() => initialValues(app.fields));
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setResult(null);

    let input;
    try {
      input = {};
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
    } catch {
      setError(copy.invalidInput);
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
        return;
      }
      setResult(payload?.result ?? null);
    } catch {
      setError(copy.error);
    } finally {
      setBusy(false);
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
          <pre className="app-result">{JSON.stringify(result, null, 2)}</pre>
        </section>
      ) : null}
    </section>
  );
}
