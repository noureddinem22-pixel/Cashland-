import Chat from "./chat-client.js";
import { getLegalConfig } from "../lib/legal/config.js";
import {
  buildHomeJsonLd,
  serializeJsonLd,
} from "../lib/marketing/structured-data.js";
import { getSiteUrl } from "../lib/site.js";
import { resolveOrganizationContactEmail } from "../lib/seo/organization.js";

export const dynamic = "force-dynamic";

export const metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  const jsonLd = buildHomeJsonLd({
    siteUrl: getSiteUrl(),
    contactEmail: resolveOrganizationContactEmail(),
  });
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Chat
        showLegal={getLegalConfig().configured}
        showCatalog={Boolean(process.env.CLIC_DINO_FEED_URL?.trim())}
      />
    </>
  );
}
