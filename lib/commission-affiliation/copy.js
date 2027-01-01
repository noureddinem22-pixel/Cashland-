import { getCalcCopy } from "../calc/copy.js";

export function getCopy(locale = "fr") {
  return getCalcCopy("commission-affiliation", locale);
}
