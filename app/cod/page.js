import { calcMetadata, CalcPage } from "../calc/calculator-page.js";

export const dynamic = "force-dynamic";

export const generateMetadata = () => calcMetadata({ toolId: "cod", path: "/cod" });

export default function Page() {
  return <CalcPage toolId="cod" path="/cod" />;
}
