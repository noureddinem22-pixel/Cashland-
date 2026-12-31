import {
  UniverseAppPage,
  universeMetadata,
  currentLocale,
} from "../universe-app-page.js";
import { summarizeControlTower } from "../../lib/control-tower/engine.js";
import { controlTowerCopy } from "../../lib/control-tower/snapshot.js";
import { buildFinancialFlow } from "../../lib/revenue/flow.js";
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
      <ControlTowerSupervision copy={copy.supervision} />
    </UniverseAppPage>
  );
}
