import { UniverseAppPage, universeMetadata } from "../universe-app-page.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return universeMetadata("dahka-fin-log");
}

export default function Page() {
  return <UniverseAppPage id="dahka-fin-log" />;
}
