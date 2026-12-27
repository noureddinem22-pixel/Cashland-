import { getCashApps } from "../lib/cash-apps.js";
import { FunnelLink } from "./funnel-tracker.js";

// Liens croisés entre les applications cash : chaque page produit mène aux
// trois autres, avec prix uniquement quand il est prouvé.
export default function CashAppsLinks({ locale = "fr", currentId = "" }) {
  const { title, apps } = getCashApps(locale);
  const others = apps.filter((app) => app.id !== currentId);
  return (
    <section className="mn-panel" aria-labelledby="cash-apps-title">
      <h2 id="cash-apps-title">{title}</h2>
      <div className="marketing-cta-row">
        {others.map((app) => (
          <FunnelLink
            key={app.id}
            event="cash_app_click"
            className="plan-cta secondary"
            href={app.href}
          >
            {app.name}
          </FunnelLink>
        ))}
        <FunnelLink
          event="dahka_ai_route_click"
          className="plan-cta secondary"
          href="/dahka-ai"
        >
          DAHKA AI
        </FunnelLink>
      </div>
      <ul>
        {others.map((app) => (
          <li key={app.id}>
            <strong>{app.name}</strong> — {app.description}{" "}
            <span className="muted">{app.price}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
