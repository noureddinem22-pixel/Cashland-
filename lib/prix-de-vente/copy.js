import { getCalcCopy } from "../calc/copy.js";

export function getCopy(locale = "fr") {
  return getCalcCopy("prix-de-vente", locale);
}
