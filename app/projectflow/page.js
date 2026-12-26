import { UniverseAppPage, universeMetadata } from "../universe-app-page.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return universeMetadata("projectflow");
}

export default function Page() {
  return <UniverseAppPage id="projectflow" />;
}
