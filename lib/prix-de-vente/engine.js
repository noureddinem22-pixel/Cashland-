// The arithmetic lives in /lib/calc/specs.js; this module is the public entry for
// the prix-de-vente calculator so tooling and tests import a stable path.
export { calculateCalc as calculate, formatCalcValue, toCalcNumber } from "../calc/engine.js";
export { getCalcSpec } from "../calc/specs.js";

import { calculateCalc } from "../calc/engine.js";
import { getCalcSpec } from "../calc/specs.js";

export const SPEC = getCalcSpec("prix-de-vente");

export function calculatePrixDeVente(input = {}) {
  return calculateCalc(SPEC, input);
}
