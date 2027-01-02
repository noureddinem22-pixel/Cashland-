"use client";

import { useEffect, useState } from "react";

const STATUS_PILL = {
  ok: "pill ready",
  degraded: "pill warn",
  fail: "pill",
  unknown: "pill",
};

const VERDICT_PILL = {
  healthy: "pill ready",
  degraded: "pill warn",
  broken: "pill",
  unverified: "pill warn",
};

function formatMeasuredAt(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

// Returns the next state instead of writing it, so the effect applies it from a
// promise callback: state written synchronously from an effect body renders
// twice and logs a react-hooks warning.
async function measureSupervision(signal) {
  try {
    const response = await fetch("/api/control-tower/supervision", {
      cache: "no-store",
      signal,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        status: "error",
        supervision: null,
        error: payload?.code || "SUPERVISION_UNAVAILABLE",
      };
    }
    return { status: "ready", supervision: payload.supervision, error: null };
  } catch (cause) {
    if (cause?.name === "AbortError") return null;
    return { status: "error", supervision: null, error: "NETWORK_ERROR" };
  }
}

export default function ControlTowerSupervision({ copy }) {
  const [state, setState] = useState({ status: "loading", supervision: null, error: null });

  useEffect(() => {
    const controller = new AbortController();
    let closed = false;
    measureSupervision(controller.signal).then((next) => {
      if (!closed && next) setState(next);
    });
    return () => {
      closed = true;
      controller.abort();
    };
  }, []);

  async function refresh() {
    setState((current) => ({ ...current, status: "loading", error: null }));
    const next = await measureSupervision();
    if (next) setState(next);
  }

  const { status, supervision, error } = state;

  return (
    <section className="mn-panel" aria-labelledby="ct-supervision">
      <h2 id="ct-supervision">{copy.title}</h2>
      <p>{copy.lead}</p>

      {status === "loading" && (
        <p role="status">{copy.loading}</p>
      )}

      {status === "error" && (
        <p role="status">
          {copy.error} <span className="badge">{error}</span>
        </p>
      )}

      {status === "ready" && supervision && (
        <>
          <p>
            <span className={VERDICT_PILL[supervision.verdict] || "pill"}>
              {copy.verdict[supervision.verdict] || supervision.verdict}
            </span>{" "}
            <span className="badge">
              {copy.measuredAt} {formatMeasuredAt(supervision.measuredAt)}
            </span>
          </p>
          <dl>
            {supervision.checks.map((entry) => (
              <div key={entry.id}>
                <dt>
                  <strong>{copy.check[entry.id] || entry.id}</strong>{" "}
                  <span className={STATUS_PILL[entry.status] || "pill"}>
                    {copy.status[entry.status] || entry.status}
                  </span>
                </dt>
                <dd>
                  {entry.evidence}
                  {entry.nextAction && (
                    <>
                      <br />
                      <em>
                        {copy.nextAction} : {entry.nextAction}
                      </em>
                    </>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}

      <p>{copy.note}</p>
      <button type="button" onClick={refresh} disabled={status === "loading"}>
        {copy.refresh}
      </button>
    </section>
  );
}
