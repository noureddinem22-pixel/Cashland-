import { getCalcCopy } from "../calc/copy.js";

export function getCopy(locale = "fr") {
  return getCalcCopy("objectif-ca", locale);
}
