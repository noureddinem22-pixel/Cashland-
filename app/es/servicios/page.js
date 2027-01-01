import LocalizedServicesPage from "../../services-localized.js";
import { servicesPageMetadata } from "../../../lib/services/localized-page.js";
import { SERVICES_COPY_ES } from "../../../lib/services/copy-es-pt.js";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return servicesPageMetadata({ locale: "es", copy: SERVICES_COPY_ES });
}

export default async function ServiciosPage({ searchParams }) {
  const params = await searchParams;
  return (
    <LocalizedServicesPage
      locale="es"
      copy={SERVICES_COPY_ES}
      searchParams={params}
    />
  );
}
