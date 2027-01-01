import { calcMetadata, CalcPage } from "../calc/calculator-page.js";

export const dynamic = "force-dynamic";

export const generateMetadata = () => calcMetadata({ toolId: "cac-ltv", path: "/cac-ltv" });

export default function Page() {
  return <CalcPage toolId="cac-ltv" path="/cac-ltv" />;
}
