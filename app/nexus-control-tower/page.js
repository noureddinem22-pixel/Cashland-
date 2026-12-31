import { UniverseAppPage, universeMetadata, currentLocale } from "../universe-app-page.js";
import { summarizeControlTower } from "../../lib/control-tower/engine.js";
import { controlTowerCopy } from "../../lib/control-tower/snapshot.js";
import ControlTowerSupervision from "../control-tower-supervision.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return universeMetadata("nexus-control-tower");
}

export default async function Page() {
  const locale = await currentLocale();
  const copy = controlTowerCopy(locale);
  const snapshot = summarizeControlTower();
  return (
    <UniverseAppPage id="nexus-control-tower">
      <section className="mn-panel" aria-labelledby="ct-registry">
        <h2 id="ct-registry">{copy.title}</h2>
        <p>{copy.lead}</p>
        <ul>
          {snapshot.apps.map((app) => (
            <li key={app.id}>
              <strong>{app.name}</strong> · {copy.status[app.status]} · {app.proven}/14 ({app.readinessPercent} %){" "}
              {copy.proven} · {copy.next[app.next]} · {copy.owner[app.nextOwner]}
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
              <strong>{copy.branch[branch.branch]}</strong> · {branch.applications} · {branch.provenCriteria}/
              {branch.totalCriteria} ({branch.readinessPercent} %) {copy.proven}
            </li>
          ))}
        </ul>
        <ol>
          {snapshot.repairQueue.map((id) => {
            const app = snapshot.apps.find((candidate) => candidate.id === id);
            return (
              <li key={id}>
                <strong>{app.name}</strong> · {copy.next[app.next]} · {copy.owner[app.nextOwner]}
              </li>
            );
          })}
        </ol>
      </section>
      <ControlTowerSupervision copy={copy.supervision} />
    </UniverseAppPage>
  );
}
