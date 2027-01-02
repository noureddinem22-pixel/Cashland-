import "./boalem.css";
import BoalemApp from "./boalem-app.js";
import { BRAND, PROVERBS } from "../../lib/boalem/content.js";
import { boalemJsonLd, boalemMetadata } from "../../lib/boalem/page-meta.js";
import { getSiteUrl } from "../../lib/site.js";

export const metadata = boalemMetadata();

export default function BoalemPage() {
  const jsonLd = boalemJsonLd(getSiteUrl());

  return (
    <>
      <script
        type="application/ld+json"
        // JSON-LD statique : aucun contenu utilisateur, seulement la fiche de
        // l'application et les proverbes déclarés dans lib/boalem/content.js.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div lang="ar-DZ" dir="rtl">
        <BoalemApp />
      </div>
      <noscript>
        <div dir="rtl" lang="ar-DZ" style={{ padding: 24 }}>
          <h1>
            {BRAND.nameAr} · {BRAND.name}
          </h1>
          <p>BOALEM a besoin de JavaScript pour la conversation.</p>
          <ul>
            {PROVERBS.map((proverb) => (
              <li key={proverb.id}>
                {proverb.text} — {proverb.latin} — {proverb.fr}
              </li>
            ))}
          </ul>
        </div>
      </noscript>
    </>
  );
}
