import { UniverseAppPage, universeMetadata } from "../universe-app-page.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return universeMetadata("nexus-control-tower");
}

export default function Page() {
  return <UniverseAppPage id="nexus-control-tower" />;
}
