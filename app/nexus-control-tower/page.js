import {
  UniverseAppPage,
  universeMetadata,
  currentLocale,
} from "../universe-app-page.js";
import { summarizeControlTower } from "../../lib/control-tower/engine.js";
import { controlTowerCopy } from "../../lib/control-tower/snapshot.js";
import { funnelErrorCode, listFunnelCounters } from "../../lib/funnel.js";
import {
  acquisitionInputFromCounters,
  buildAcquisitionView,
} from "../../lib/revenue/acquisition.js";
import { buildFinancialFlow } from "../../lib/revenue/flow.js";
import { readMeasuredRevenue } from "../../lib/revenue/ledger.js";
import { publicRevenueView } from "../../lib/revenue/measured.js";
import { buildGoogleEntity } from "../../lib/control-tower/google-entity.js";
import { planMarketLaunch } from "../../lib/billing/markets.js";
import ControlTowerSupervision from "../control-tower-supervision.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return universeMetadata("nexus-control-tower");
}

// The revenue line never invents a figure: it names the measurement state, and
// publishes amounts only when the ledger was read and the owner opted in.
function revenueText(copy, revenue) {
  const labels = copy.monetization.revenue;
  const invoices = copy.monetization.paidInvoices.replace(
    "{count}",
    String(revenue.paidInvoiceCount),
  );
  if (revenue.state === "unmeasured") {
    return `${labels.unmeasured} (${revenue.reason || labels.unknownReason})`;
  }
  if (revenue.state === "empty") return labels.empty;
  if (!revenue.amountsPublished) return `${labels.hidden} ${invoices}`;
  const amounts = revenue.currencies.map((row) => row.netLabel).join(", ");
  return `${amounts} ${labels.net} ${invoices}`;
}

function acquisitionText(copy, acquisition) {
  const labels = copy.monetization;
  if (acquisition.state !== "measured") {
    return `${labels.acquisitionUnmeasured} (${acquisition.reason || labels.revenue.unknownReason})`;
  }
  const counts = Object.fromEntries(
    acquisition.steps.map((step) => [step.id, step.count ?? 0]),
  );
  return labels.acquisitionLine
    .replace("{landing}", String(counts.landing_view ?? 0))
    .replace("{pricing}", String(counts.pricing_view ?? 0))
    .replace("{intents}", String(counts.order_intent ?? 0))
    .replace("{orders}", String(counts.checkout_started ?? 0));
}

export default async function Page() {
  const locale = await currentLocale();
  const copy = controlTowerCopy(locale);
  const snapshot = summarizeControlTower();
  // Read from the deployment's own configuration and its billing ledger: the
  // tower may show a blocked path as blocked and an unread ledger as unmeasured,
  // never a revenue it cannot prove.
  const measured = await readMeasuredRevenue({ env: process.env });
  const revenue = publicRevenueView(measured, {
    exposeAmounts: process.env.REVENUE_PUBLIC === "true",
  });
  const flow = buildFinancialFlow({ env: process.env, measured });
  // Same rule as the revenue: without a readable store the funnel is unmeasured,
  // so the tower prints "no figure" instead of four zeros.
  let counters = { configured: false, days: 30, rows: [] };
  let countersReason = "FUNNEL_NOT_CONFIGURED";
  try {
    counters = await listFunnelCounters({ days: 30 });
    if (!counters.configured) countersReason = "FUNNEL_NOT_CONFIGURED";
  } catch (error) {
    // The SQLSTATE tells an owner what to fix; the driver message never ships.
    countersReason = `FUNNEL_READ_FAILED:${funnelErrorCode(error)}`;
  }
  const acquisition = buildAcquisitionView({
    funnel: acquisitionInputFromCounters(counters, countersReason),
    measured,
  });
  const google = buildGoogleEntity({ env: process.env });
  const marketPlan = planMarketLaunch({ env: process.env, provider: flow.provider });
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
            {copy.monetization.proven} : {revenueText(copy, revenue)}
            <br />
            {copy.monetization.acquisition} : {acquisitionText(copy, acquisition)}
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
              <code>{check.code}</code> · {copy.google.checks[check.code] || check.detail} ·{" "}
              {check.ok ? copy.google.ok : copy.google.ko}
            </li>
          ))}
        </ul>
      </section>
      <section className="mn-panel" aria-labelledby="ct-waves">
        <h2 id="ct-waves">{copy.waves.title}</h2>
        <p>{copy.waves.lead}</p>
        <ul>
          {marketPlan.byWave.map((wave) => {
            const earned = flow.revenueByMarket.waves.find(
              (candidate) => candidate.id === wave.id,
            );
            return (
              <li key={wave.id}>
                <strong>{copy.waves.wave[wave.id] || wave.label}</strong> · {wave.chargeable}/
                {wave.total} {copy.waves.sellable} ·{" "}
                {flow.revenueByMarket.unmeasured
                  ? copy.monetization.revenue.unmeasuredShort
                  : `${earned?.earning ?? 0} ${copy.monetization.marketEarning}`}
                {earned?.singleCurrencyNet ? ` · ${earned.singleCurrencyNet.netLabel}` : ""}
              </li>
            );
          })}
        </ul>
        <p>
          {copy.waves.ready} : {marketPlan.summary.strictReady}/{marketPlan.summary.total}
        </p>
      </section>
      <ControlTowerSupervision copy={copy.supervision} />
    </UniverseAppPage>
  );
}
