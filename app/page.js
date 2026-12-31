import Chat from "./chat-client.js";
import { getLegalConfig } from "../lib/legal/config.js";
import {
  buildHomeJsonLd,
  serializeJsonLd,
} from "../lib/marketing/structured-data.js";
import { getSiteUrl } from "../lib/site.js";
import {
  resolveOrganizationContactEmail,
  resolveOrganizationSameAs,
} from "../lib/seo/organization.js";

export const dynamic = "force-dynamic";

export const metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  const legal = getLegalConfig();
  const jsonLd = buildHomeJsonLd({
    siteUrl: getSiteUrl(),
    contactEmail: resolveOrganizationContactEmail(),
    sameAs: resolveOrganizationSameAs(),
    legal,
  });
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Chat
        showLegal={legal.configured}
        showCatalog={Boolean(process.env.CLIC_DINO_FEED_URL?.trim())}
      />
    </>
  );
}
