import { UniverseAppPage, universeMetadata } from "../universe-app-page.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return universeMetadata("boalem-ai");
}

export default function Page() {
  return <UniverseAppPage id="boalem-ai" />;
}
