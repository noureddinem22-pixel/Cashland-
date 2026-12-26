import {
  UniverseIndexPage,
  universeIndexMetadata,
} from "../universe-app-page.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return universeIndexMetadata();
}

export default function Page() {
  return <UniverseIndexPage />;
}
