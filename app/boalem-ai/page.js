import Link from "next/link";
import { UniverseAppPage, universeMetadata } from "../universe-app-page.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return universeMetadata("boalem-ai");
}

export default function Page() {
  return (
    <UniverseAppPage id="boalem-ai">
      <section className="mn-panel" aria-labelledby="ua-boalem-live">
        <h2 id="ua-boalem-live">تجربة بوعلام الكاملة · L'expérience BOALEM</h2>
        <p>
          Le moteur ci-dessus est déterministe : il détecte la langue et prépare un
          brouillon. La conversation complète (darija, proverbes, messages, entretien,
          budget) se tient dans l&apos;espace BOALEM.
        </p>
        <div className="marketing-cta-row">
          <Link className="plan-cta" href="/boalem">
            افتح بوعلام · Ouvrir BOALEM
          </Link>
        </div>
      </section>
    </UniverseAppPage>
  );
}
