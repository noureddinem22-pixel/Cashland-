import {
  UniverseAppPage,
  currentLocale,
  universeMetadata,
} from "../universe-app-page.js";
import CashflowClient from "./cashflow-client.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return universeMetadata("dahka-fin-log");
}

export default async function Page() {
  const locale = await currentLocale();
  return (
    <UniverseAppPage id="dahka-fin-log">
      <CashflowClient locale={locale} />
    </UniverseAppPage>
  );
}
