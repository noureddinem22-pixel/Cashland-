import { calcMetadata, CalcPage } from "../calc/calculator-page.js";

export const dynamic = "force-dynamic";

export const generateMetadata = () => calcMetadata({ toolId: "objectif-ca", path: "/objectif-ca" });

export default function Page() {
  return <CalcPage toolId="objectif-ca" path="/objectif-ca" />;
}
