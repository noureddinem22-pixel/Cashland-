import { UniverseAppPage, universeMetadata } from "../universe-app-page.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return universeMetadata("aura-automation-hub");
}

export default function Page() {
  return <UniverseAppPage id="aura-automation-hub" />;
}
