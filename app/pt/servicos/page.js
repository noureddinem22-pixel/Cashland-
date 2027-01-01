import LocalizedServicesPage from "../../services-localized.js";
import { servicesPageMetadata } from "../../../lib/services/localized-page.js";
import { SERVICES_COPY_PT } from "../../../lib/services/copy-es-pt.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return servicesPageMetadata({ locale: "pt", copy: SERVICES_COPY_PT });
}

export default async function ServicosPage({ searchParams }) {
  const params = await searchParams;
  return (
    <LocalizedServicesPage
      locale="pt"
      copy={SERVICES_COPY_PT}
      searchParams={params}
    />
  );
}
