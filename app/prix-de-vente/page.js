import { calcMetadata, CalcPage } from "../calc/calculator-page.js";

export const dynamic = "force-dynamic";

export const generateMetadata = () => calcMetadata({ toolId: "prix-de-vente", path: "/prix-de-vente" });

export default function Page() {
  return <CalcPage toolId="prix-de-vente" path="/prix-de-vente" />;
}
