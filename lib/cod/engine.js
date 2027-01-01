// The arithmetic lives in /lib/calc/specs.js; this module is the public entry for
// the cod calculator so tooling and tests import a stable path.
export { calculateCalc as calculate, formatCalcValue, toCalcNumber } from "../calc/engine.js";
export { getCalcSpec } from "../calc/specs.js";

import { calculateCalc } from "../calc/engine.js";
import { getCalcSpec } from "../calc/specs.js";

export const SPEC = getCalcSpec("cod");

export function calculateCod(input = {}) {
  return calculateCalc(SPEC, input);
}
