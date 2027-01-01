import {
  UniverseAppPage,
  universeMetadata,
  currentLocale,
} from "../universe-app-page.js";
import { summarizeControlTower } from "../../lib/control-tower/engine.js";
import { controlTowerCopy } from "../../lib/control-tower/snapshot.js";
import { buildFinancialFlow } from "../../lib/revenue/flow.js";
import { buildGoogleEntity } from "../../lib/control-tower/google-entity.js";
import { planMarketLaunch } from "../../lib/billing/markets.js";
import { buildUniverseMap, universeCopy } from "../../lib/universe/map.js";
import ControlTowerSupervision from "../control-tower-supervision.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return universeMetadata("nexus-control-tower");
}

export default async function Page() {
  const locale = await currentLocale();
  const copy = controlTowerCopy(locale);
  const snapshot = summarizeControlTower();
  // Read from the deployment's own configuration: the tower may show a blocked
  // path as blocked, never a revenue it cannot prove.
  const flow = buildFinancialFlow({ env: process.env });
  const google = buildGoogleEntity({ env: process.env });
  const marketPlan = planMarketLaunch({ env: process.env, provider: flow.provider });
  const universe = buildUniverseMap({ env: process.env });
  const universeLabels = universeCopy(locale);
  return (
    <UniverseAppPage id="nexus-control-tower">
      <section className="mn-panel" aria-labelledby="ct-registry">
        <h2 id="ct-registry">{copy.title}</h2>
        <p>{copy.lead}</p>
        <ul>
          {snapshot.apps.map((app) => (
            <li key={app.id}>
              <strong>{app.name}</strong> · {copy.status[app.status]} · {app.proven}/14 (
              {app.readinessPercent} %) {copy.proven} · {copy.next[app.next]} ·{" "}
              {copy.owner[app.nextOwner]}
            </li>
          ))}
        </ul>
      </section>
      <section className="mn-panel" aria-labelledby="ct-functional">
        <h2 id="ct-functional">{copy.functional}</h2>
        <p>{copy.functionalNote}</p>
        <ul>
          {snapshot.apps.map((app) => (
            <li key={app.id}>
              <strong>{app.name}</strong> ·{" "}
              {app.functionalTest.runnable ? (
                <a href={app.functionalTest.path}>{app.functionalTest.path}</a>
              ) : (
                copy.status[app.status]
              )}
            </li>
          ))}
        </ul>
      </section>
      <section className="mn-panel" aria-labelledby="ct-organisation">
        <h2 id="ct-organisation">{copy.organisation}</h2>
        <ul>
          {snapshot.organization.map((branch) => (
            <li key={branch.branch}>
              <strong>{copy.branch[branch.branch]}</strong> · {branch.applications} ·{" "}
              {branch.provenCriteria}/{branch.totalCriteria} ({branch.readinessPercent} %){" "}
              {copy.proven}
            </li>
          ))}
        </ul>
        <ol>
          {snapshot.repairQueue.map((id) => {
            const app = snapshot.apps.find((candidate) => candidate.id === id);
            return (
              <li key={id}>
                <strong>{app.name}</strong> · {copy.next[app.next]} ·{" "}
                {copy.owner[app.nextOwner]}
              </li>
            );
          })}
        </ol>
      </section>
      <section className="mn-panel" aria-labelledby="ct-monetization">
        <h2 id="ct-monetization">{copy.monetization.title}</h2>
        <p>{copy.monetization.lead}</p>
        <ul>
          <li>
            {copy.monetization.currencies} · {flow.summary.totalCurrencies} ·{" "}
            {copy.monetization.sellable} {flow.summary.sellableCurrencies} (
            {copy.monetization.checkout} {flow.summary.checkout},{" "}
            {copy.monetization.manual} {flow.summary.manual})
          </li>
          <li>
            {copy.monetization.prepared} {flow.summary.prepared} ·{" "}
            {copy.monetization.blocked} {flow.summary.blocked}
          </li>
          <li>
            {copy.monetization.appsReady} {flow.applicationsReady}/
            {flow.applications.length}
          </li>
          <li>
            {copy.monetization.proven} :{" "}
            {(flow.summary.provenRevenueCents / 100).toLocaleString(
              locale === "dz" ? "ar-DZ" : locale,
              { minimumFractionDigits: 2, maximumFractionDigits: 2 },
            )}{" "}
            €
          </li>
        </ul>
        <h3>{copy.monetization.channels}</h3>
        <ul>
          {flow.applications.map((application) => (
            <li key={application.id}>
              <strong>{application.id}</strong> ·{" "}
              {copy.monetization.channel[application.monetization] ||
                application.monetization}{" "}
              · {copy.monetization.appStatus[application.status] || application.status}
              {application.blockedBy ? ` · ${application.blockedBy}` : ""}
            </li>
          ))}
        </ul>
        <h3>{copy.monetization.blockers}</h3>
        {flow.blockers.length === 0 ? (
          <p>{copy.monetization.none}</p>
        ) : (
          <ol>
            {flow.blockers.map((blocker) => (
              <li key={blocker.code}>
                <code>{blocker.code}</code> · {copy.owner[blocker.owner] || blocker.owner}{" "}
                · {copy.monetization.blocker[blocker.code] || blocker.nextAction}
              </li>
            ))}
          </ol>
        )}
      </section>
      <section className="mn-panel" aria-labelledby="ct-google">
        <h2 id="ct-google">{copy.google.title}</h2>
        <p>{copy.google.lead}</p>
        <p>
          {google.ok}/{google.total} {copy.google.ready} ({google.readinessPercent} %)
        </p>
        <ul>
          {google.checks.map((check) => (
            <li key={check.code}>
              <code>{check.code}</code> · {copy.google.checks[check.code] || check.detail}{" "}
              · {check.ok ? copy.google.ok : copy.google.ko}
            </li>
          ))}
        </ul>
      </section>
      <section className="mn-panel" aria-labelledby="ct-waves">
        <h2 id="ct-waves">{copy.waves.title}</h2>
        <p>{copy.waves.lead}</p>
        <ul>
          {marketPlan.byWave.map((wave) => (
            <li key={wave.id}>
              <strong>{copy.waves.wave[wave.id] || wave.label}</strong> ·{" "}
              {wave.chargeable}/{wave.total} {copy.waves.sellable}
            </li>
          ))}
        </ul>
        <p>
          {copy.waves.ready} : {marketPlan.summary.strictReady}/{marketPlan.summary.total}
        </p>
      </section>
      <section className="mn-panel" aria-labelledby="ct-universe">
        <h2 id="ct-universe">{universeLabels.title}</h2>
        <p>{universeLabels.lead}</p>
        <p>
          {universe.summary.ready}/{universe.summary.nodes} ·{" "}
          {universe.summary.sellableCurrencies}/{universe.summary.totalCurrencies} ·{" "}
          {universeLabels.labels.mrr_arr}
          {": "}
          {universeLabels.status[universe.summary.mrrMeasurable ? "ready" : "unknown"]}
        </p>
        <ol>
          {universe.nodes.map((entry) => (
            <li key={entry.id}>
              <strong>{universeLabels.labels[entry.id]}</strong> ·{" "}
              {universeLabels.status[entry.status]} · {entry.evidence} ·{" "}
              {universeLabels.owner[entry.owner]}
              {entry.href ? (
                <>
                  {" · "}
                  <a href={entry.href}>{entry.href}</a>
                </>
              ) : null}
            </li>
          ))}
        </ol>
      </section>
      <ControlTowerSupervision copy={copy.supervision} />
    </UniverseAppPage>
  );
}
