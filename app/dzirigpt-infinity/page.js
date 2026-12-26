import { UniverseAppPage, universeMetadata } from "../universe-app-page.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return universeMetadata("dzirigpt-infinity");
}

export default function Page() {
  return <UniverseAppPage id="dzirigpt-infinity" />;
}
