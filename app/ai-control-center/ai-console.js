"use client";

import { useCallback, useState } from "react";
import styles from "./ai-control-center.module.css";

// One badge per honest lifecycle state. A provider left without a passing test
// must read as muted, never as green.
const STATUS_BADGE = {
  connected: styles.badgeHealthy,
  configured: styles.badgeWatch,
  rejected: styles.badgeBroken,
  unreachable: styles.badgeBroken,
  incomplete: styles.badgeWatch,
  unconfirmed: styles.badgeMuted,
  unconfigured: styles.badgeMuted,
};

export default function AiConsole({ copy, enabled = false }) {
  const [inventory, setInventory] = useState(null);
  const [error, setError] = useState(enabled ? null : "AI_CONTROL_NOT_CONFIGURED");
  const [testing, setTesting] = useState(null);
  const [prompt, setPrompt] = useState("");
  const [plan, setPlan] = useState(null);
  const [planning, setPlanning] = useState(false);
  // The operator token lives in component memory only: never localStorage, never
  // a cookie, so closing the tab removes it.
  const [token, setToken] = useState("");
  const [unlocked, setUnlocked] = useState(false);

  const authHeaders = useCallback(
    (extra = {}) => ({ ...extra, Authorization: `Bearer ${token}` }),
    [token],
  );

  const load = useCallback(
    async (value = token) => {
      try {
        const response = await fetch("/api/ai/providers", {
          headers: { Authorization: `Bearer ${value}` },
          cache: "no-store",
        });
        const payload = await response.json();
        if (!response.ok) {
          setUnlocked(false);
          setError(payload?.code || "AI_UNAVAILABLE");
          return;
        }
        setInventory(payload);
        setError(null);
        setUnlocked(true);
      } catch {
        setError("NETWORK_ERROR");
      }
    },
    [token],
  );

  async function unlock(event) {
    event.preventDefault();
    if (!token.trim()) return;
    await load(token);
  }

  async function probe(providerId) {
    setTesting(providerId);
    try {
      const response = await fetch("/api/ai/probe", {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ provider: providerId }),
      });
      const payload = await response.json();
      if (response.ok && payload?.state) {
        setInventory((current) => replaceProvider(current, payload.state));
      } else {
        setError(payload?.code || "AI_UNAVAILABLE");
      }
    } catch {
      setError("NETWORK_ERROR");
    } finally {
      setTesting(null);
    }
  }

  async function buildPlan(event) {
    event.preventDefault();
    if (!prompt.trim()) return;
    setPlanning(true);
    try {
      const response = await fetch("/api/ai/plan", {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ prompt }),
      });
      const payload = await response.json();
      if (response.ok) setPlan(payload.plan);
      else setError(payload?.code || "INVALID_PROMPT");
    } catch {
      setError("NETWORK_ERROR");
    } finally {
      setPlanning(false);
    }
  }

  const providers = inventory?.providers || [];
  const agents = inventory?.agents || [];
  const usage = inventory?.usage;

  // Nothing is rendered before an operator unlocks the console: no inventory, no
  // provider names, no connection state.
  if (!enabled) {
    return (
      <section className={styles.section} aria-labelledby="ai-locked">
        <h2 className={styles.sectionTitle} id="ai-locked">
          {copy.lockDisabledTitle}
        </h2>
        <p className={styles.alert} role="status">
          {copy.lockDisabledBody}
        </p>
      </section>
    );
  }

  if (!unlocked) {
    return (
      <section className={styles.section} aria-labelledby="ai-locked">
        <h2 className={styles.sectionTitle} id="ai-locked">
          {copy.lockTitle}
        </h2>
        <p className={styles.meta}>{copy.lockBody}</p>
        {error ? (
          <p className={styles.alert} role="alert">
            {copy.errors[error] || copy.errors.AI_UNAVAILABLE}
          </p>
        ) : null}
        <form onSubmit={unlock}>
          <label htmlFor="ai-token">{copy.lockLabel}</label>
          <input
            autoComplete="off"
            id="ai-token"
            onChange={(event) => setToken(event.target.value)}
            placeholder={copy.lockPlaceholder}
            type="password"
            value={token}
          />
          <button className={styles.button} disabled={!token.trim()} type="submit">
            {copy.lockButton}
          </button>
        </form>
      </section>
    );
  }

  return (
    <div>
      <section className={styles.section} aria-labelledby="ai-summary">
        <h2 className={styles.sectionTitle} id="ai-summary">
          {copy.summaryLabel}
        </h2>
        {error ? (
          <p className={styles.alert} role="alert">
            {copy.errors[error] || copy.errors.AI_UNAVAILABLE}
          </p>
        ) : null}
        {inventory ? (
          <>
            <dl className={styles.counts}>
              <Count label={copy.summary.total} value={inventory.counts.total} />
              <Count label={copy.summary.connected} value={inventory.counts.connected} />
              <Count
                label={copy.summary.configured}
                value={inventory.counts.configured}
              />
              <Count
                label={copy.summary.unconfigured}
                value={inventory.counts.unconfigured}
              />
              <Count
                label={copy.summary.unconfirmed}
                value={inventory.counts.unconfirmed}
              />
              <Count label={copy.summary.inferable} value={inventory.inferableCount} />
            </dl>
            <p className={styles.meta}>
              {copy.fetchedAt} {formatDate(inventory.fetchedAt)}
            </p>
          </>
        ) : (
          <p className={styles.empty}>{copy.loading}</p>
        )}
      </section>

      <section className={styles.section} aria-labelledby="ai-providers">
        <h2 className={styles.sectionTitle} id="ai-providers">
          {copy.providersTitle}
        </h2>
        <p className={styles.meta}>{copy.providersNote}</p>
        {providers.length ? (
          <div
            aria-label={copy.providersTitle}
            className={styles.tableWrap}
            role="region"
            tabIndex={0}
          >
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">{copy.colProvider}</th>
                  <th scope="col">{copy.colKind}</th>
                  <th scope="col">{copy.colStatus}</th>
                  <th scope="col">{copy.colCapabilities}</th>
                  <th scope="col">{copy.colModels}</th>
                  <th scope="col">{copy.colAction}</th>
                </tr>
              </thead>
              <tbody>
                {providers.map((provider) => (
                  <tr key={provider.id}>
                    <th scope="row">{provider.label}</th>
                    <td>{copy.kind[provider.kind] || provider.kind}</td>
                    <td>
                      <span
                        className={`${styles.badge} ${STATUS_BADGE[provider.status] || styles.badgeMuted}`}
                      >
                        {copy.status[provider.status] || provider.status}
                      </span>
                      {provider.reason ? (
                        <span className={styles.meta}>
                          {" "}
                          — {copy.reason[provider.reason] || provider.reason}
                        </span>
                      ) : null}
                    </td>
                    <td>{provider.capabilities.join(", ") || "—"}</td>
                    <td>
                      {provider.probe?.ok && provider.probe.models.length ? (
                        <>
                          <span className={styles.mono}>
                            {provider.probe.models.slice(0, 3).join(", ")}
                          </span>{" "}
                          <span className={styles.meta}>({copy.modelsLive})</span>
                        </>
                      ) : provider.knownModels.length ? (
                        <>
                          <span className={styles.mono}>
                            {provider.knownModels.join(", ")}
                          </span>{" "}
                          <span className={styles.meta}>({copy.modelsHint})</span>
                        </>
                      ) : (
                        <span className={styles.meta}>{copy.noModels}</span>
                      )}
                    </td>
                    <td>
                      <button
                        className={styles.buttonQuiet}
                        disabled={testing === provider.id}
                        onClick={() => probe(provider.id)}
                        type="button"
                      >
                        {testing === provider.id ? copy.testing : copy.testOne}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <section className={styles.section} aria-labelledby="ai-agents">
        <h2 className={styles.sectionTitle} id="ai-agents">
          {copy.agentsTitle}
        </h2>
        <p className={styles.meta}>{copy.agentsNote}</p>
        {agents.length ? (
          <div
            aria-label={copy.agentsTitle}
            className={styles.tableWrap}
            role="region"
            tabIndex={0}
          >
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">{copy.colAgent}</th>
                  <th scope="col">{copy.colResponsibility}</th>
                  <th scope="col">{copy.colPermission}</th>
                  <th scope="col">{copy.colProviders}</th>
                </tr>
              </thead>
              <tbody>
                {agents.map((agent) => (
                  <tr key={agent.id}>
                    <th scope="row">{agent.label}</th>
                    <td>{agent.responsibility}</td>
                    <td>{copy.permission[agent.permission] || agent.permission}</td>
                    <td>
                      {agent.allowedProviders.length ? (
                        agent.allowedProviders.join(", ")
                      ) : (
                        <span className={styles.meta}>{copy.noProviderAllowed}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <section className={styles.section} aria-labelledby="ai-orchestrator">
        <h2 className={styles.sectionTitle} id="ai-orchestrator">
          {copy.orchestratorTitle}
        </h2>
        <p className={styles.meta}>{copy.orchestratorNote}</p>
        <form onSubmit={buildPlan}>
          <label htmlFor="ai-prompt">{copy.promptLabel}</label>
          <textarea
            id="ai-prompt"
            onChange={(event) => setPrompt(event.target.value)}
            placeholder={copy.promptPlaceholder}
            rows={3}
            value={prompt}
          />
          <button
            className={styles.button}
            disabled={planning || !prompt.trim()}
            type="submit"
          >
            {planning ? copy.planning : copy.planButton}
          </button>
        </form>
        {plan ? (
          <div className={styles.statusBar}>
            <p>
              <strong>{copy.planTask}</strong> {plan.task.kind} ·{" "}
              <strong>{copy.planNeeds}</strong> {plan.task.needs.join(", ")}
            </p>
            <p>
              <strong>{copy.planExecutable}</strong>{" "}
              {plan.executable ? copy.yes : copy.planNotExecutable}
            </p>
            <h3>{copy.planSteps}</h3>
            <ol>
              {plan.steps.map((step) => (
                <li key={step.id}>
                  {step.id} — {step.description}
                  {step.requiresHumanApproval ? ` (${copy.securityItems.human})` : ""}
                </li>
              ))}
            </ol>
            <h3>{copy.planRouting}</h3>
            <ul>
              {plan.routing.primary.length ? (
                plan.routing.primary.map((route) => (
                  <li key={route.providerId}>
                    {route.label} — {copy.status[route.status] || route.status}
                  </li>
                ))
              ) : (
                <li className={styles.meta}>{copy.noProviderAllowed}</li>
              )}
            </ul>
            {plan.blockers.length ? (
              <>
                <h3>{copy.planBlockers}</h3>
                <ul>
                  {plan.blockers.map((blocker) => (
                    <li key={blocker.code}>
                      {blocker.code} — {blocker.nextAction} ({blocker.owner})
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className={styles.section} aria-labelledby="ai-cost">
        <h2 className={styles.sectionTitle} id="ai-cost">
          {copy.costTitle}
        </h2>
        <p className={styles.meta}>{copy.costNote}</p>
        <dl className={styles.counts}>
          <Count label={copy.costCalls} value={usage?.calls ?? 0} />
          <Count label={copy.costTokens} value={usage?.tokens ?? 0} />
          <Count label={copy.costSpend} value={spendLabel(usage, copy)} />
          <Count
            label={copy.costLatency}
            value={
              usage?.averageLatencyMs == null
                ? copy.notMeasured
                : `${usage.averageLatencyMs} ms`
            }
          />
          <Count
            label={copy.costErrors}
            value={
              usage?.errorRate == null
                ? copy.notMeasured
                : `${Math.round(usage.errorRate * 100)} %`
            }
          />
        </dl>
      </section>

      <section className={styles.section} aria-labelledby="ai-security">
        <h2 className={styles.sectionTitle} id="ai-security">
          {copy.securityTitle}
        </h2>
        <ul>
          {Object.values(copy.securityItems).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="ai-limits">
        <h2 className={styles.sectionTitle} id="ai-limits">
          {copy.limitsTitle}
        </h2>
        <ul className={styles.limits}>
          {Object.values(copy.limits).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

// A definition list entry: the label is the term, the figure is its description.
function Count({ label, value }) {
  return (
    <div className={styles.count}>
      <dt className={styles.countLabel}>{label}</dt>
      <dd className={styles.countValue}>{value}</dd>
    </div>
  );
}

function replaceProvider(inventory, state) {
  if (!inventory) return inventory;
  const providers = inventory.providers.map((entry) =>
    entry.id === state.id ? state : entry,
  );
  const counts = { ...inventory.counts };
  for (const key of Object.keys(counts)) {
    if (key === "total") continue;
    counts[key] = providers.filter((entry) => entry.status === key).length;
  }
  return {
    ...inventory,
    providers,
    counts,
    connectedCount: counts.connected,
    inferableCount: providers.filter((entry) => entry.canInfer).length,
  };
}

function spendLabel(usage, copy) {
  if (!usage?.byProvider?.length) return copy.notMeasured;
  const lines = usage.byProvider.flatMap((entry) =>
    entry.spend.map((line) => `${line.amount} ${line.currency}`),
  );
  return lines.length ? lines.join(", ") : copy.notMeasured;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toISOString().replace("T", " ").slice(0, 19);
}
