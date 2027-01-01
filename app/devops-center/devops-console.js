"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "./devops-center.module.css";

const STATUS_CLASS = {
  healthy: "badgeHealthy",
  watch: "badgeWatch",
  broken: "badgeBroken",
  unverified: "badgeMuted",
  unconfigured: "badgeMuted",
};

function badgeClass(status) {
  return STATUS_CLASS[status] || "badgeMuted";
}

function formatCount(value) {
  return Number.isFinite(value) ? String(value) : "—";
}

function formatAge(days, copy) {
  if (days === null || days === undefined) return "—";
  return `${days} ${copy.repoTable.days}`;
}

export default function DevopsConsole({ copy }) {
  const [state, setState] = useState({ phase: "loading", summary: null, error: null });

  const load = useCallback(
    async (signal) => {
      try {
        const response = await fetch("/api/devops", { cache: "no-store", signal });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          const code = payload?.code || "DEVOPS_UNAVAILABLE";
          setState({
            phase: "error",
            summary: payload?.summary || null,
            error: copy.error[code] || copy.error.DEVOPS_UNAVAILABLE,
          });
          return;
        }
        setState({ phase: "ready", summary: payload.summary, error: null });
      } catch (cause) {
        if (cause?.name === "AbortError") return;
        setState({ phase: "error", summary: null, error: copy.error.NETWORK_ERROR });
      }
    },
    [copy],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  function refresh() {
    setState({ phase: "loading", summary: state.summary, error: null });
    load();
  }

  const { phase, summary, error } = state;
  const counts = summary?.counts;
  const status = phase === "error" && !summary ? "unverified" : summary?.status;

  return (
    <>
      <div className={styles.statusBar} data-testid="devops-status">
        <span className={`${styles.badge} ${styles[badgeClass(status)]}`}>
          <span className={styles.dot} aria-hidden="true" />
          {copy.statusLabel}: {copy.status[status] || copy.status.unverified}
        </span>
        {summary?.fetchedAt ? (
          <span className={styles.meta}>
            {copy.fetchedAt} {new Date(summary.fetchedAt).toLocaleString()}
          </span>
        ) : null}
        {phase === "loading" ? <span className={styles.meta}>{copy.loading}</span> : null}
        <button className={styles.buttonQuiet} type="button" onClick={refresh}>
          {copy.refresh}
        </button>
      </div>

      {error ? (
        <p className={styles.alert} role="alert">
          {error}
        </p>
      ) : null}

      <section className={styles.section} id="overview" aria-labelledby="devops-overview">
        <h2 className={styles.sectionTitle} id="devops-overview">
          {copy.nav.overview}
        </h2>
        <div className={styles.counts}>
          {[
            "repos",
            "healthy",
            "watch",
            "broken",
            "unverified",
            "openPrs",
            "stalePrs",
          ].map((key) => (
            <div className={styles.count} key={key}>
              <span className={styles.countValue}>{formatCount(counts?.[key])}</span>
              <span className={styles.countLabel}>{copy.counts[key]}</span>
            </div>
          ))}
        </div>
      </section>

      <section
        className={styles.section}
        id="repositories"
        aria-labelledby="devops-repos"
      >
        <h2 className={styles.sectionTitle} id="devops-repos">
          {copy.repoTable.title}
        </h2>
        {summary?.repos?.length ? (
          <div
            aria-label={copy.repoTable.title}
            className={styles.tableWrap}
            role="region"
            tabIndex={0}
          >
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">{copy.repoTable.repo}</th>
                  <th scope="col">{copy.repoTable.branch}</th>
                  <th scope="col">{copy.repoTable.ci}</th>
                  <th scope="col">{copy.repoTable.commit}</th>
                  <th scope="col">{copy.repoTable.age}</th>
                  <th scope="col">{copy.repoTable.openPrs}</th>
                  <th scope="col">{copy.repoTable.status}</th>
                </tr>
              </thead>
              <tbody>
                {summary.repos.map((repo) => (
                  <tr key={repo.repo}>
                    <td className={styles.mono}>{repo.repo}</td>
                    <td className={styles.mono}>{repo.defaultBranch || "—"}</td>
                    <td>
                      {copy.ci[repo.ci?.code] || copy.ci.CI_UNKNOWN}
                      {repo.ci?.run?.htmlUrl ? (
                        <>
                          {" "}
                          <a
                            href={repo.ci.run.htmlUrl}
                            rel="noreferrer noopener"
                            target="_blank"
                          >
                            #{repo.ci.run.id}
                          </a>
                        </>
                      ) : null}
                    </td>
                    <td className={styles.mono}>
                      {repo.latestCommit?.sha ? repo.latestCommit.sha.slice(0, 7) : "—"}
                    </td>
                    <td>{formatAge(repo.latestCommit?.ageDays, copy)}</td>
                    <td>{formatCount(repo.openPrs)}</td>
                    <td>
                      <span
                        className={`${styles.badge} ${styles[badgeClass(repo.status)]}`}
                      >
                        {copy.status[repo.status] || copy.status.unverified}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.empty}>{copy.repoTable.empty}</p>
        )}
      </section>

      <section className={styles.section} id="blockers" aria-labelledby="devops-blockers">
        <h2 className={styles.sectionTitle} id="devops-blockers">
          {copy.blockers.title}
        </h2>
        {summary?.blockers?.length ? (
          <div
            aria-label={copy.blockers.title}
            className={styles.tableWrap}
            role="region"
            tabIndex={0}
          >
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">{copy.blockers.code}</th>
                  <th scope="col">{copy.blockers.repo}</th>
                  <th scope="col">{copy.blockers.owner}</th>
                  <th scope="col">{copy.blockers.nextAction}</th>
                </tr>
              </thead>
              <tbody>
                {summary.blockers.map((entry, index) => (
                  <tr key={`${entry.code}-${entry.repo || "global"}-${index}`}>
                    <td className={styles.mono}>{entry.code}</td>
                    <td className={styles.mono}>{entry.repo || "—"}</td>
                    <td>{copy.owners[entry.owner] || copy.owners.owner}</td>
                    <td>
                      {copy.actions[entry.nextAction] || copy.actions.verify_manually}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.empty}>{copy.blockers.empty}</p>
        )}
      </section>

      <section className={styles.section} id="limits" aria-labelledby="devops-limits">
        <h2 className={styles.sectionTitle} id="devops-limits">
          {copy.limits.title}
        </h2>
        <ul className={styles.limits}>
          {copy.limits.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
