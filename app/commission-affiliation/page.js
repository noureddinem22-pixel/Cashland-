import { calcMetadata, CalcPage } from "../calc/calculator-page.js";

export const dynamic = "force-dynamic";

export const generateMetadata = () => calcMetadata({ toolId: "commission-affiliation", path: "/commission-affiliation" });

export default function Page() {
  return <CalcPage toolId="commission-affiliation" path="/commission-affiliation" />;
}
