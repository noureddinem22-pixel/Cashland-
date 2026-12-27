import { UniverseAppPage, universeMetadata, currentLocale } from "../universe-app-page.js";
import { summarizeControlTower } from "../../lib/control-tower/engine.js";
import { controlTowerCopy } from "../../lib/control-tower/snapshot.js";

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
              {copy.proven} · {copy.next[app.next]}
            </li>
          ))}
        </ul>
      </section>
    </UniverseAppPage>
  );
}
