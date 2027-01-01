// The arithmetic lives in /lib/calc/specs.js; this module is the public entry for
// the objectif-ca calculator so tooling and tests import a stable path.
import { calculateCalc } from "../calc/engine.js";
import { getCalcSpec } from "../calc/specs.js";

export { formatCalcValue, toCalcNumber } from "../calc/engine.js";

export const SPEC = getCalcSpec("objectif-ca");

export function calculateObjectifCa(input = {}) {
  return calculateCalc(SPEC, input);
}
