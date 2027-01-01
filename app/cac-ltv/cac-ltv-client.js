"use client";

// Thin re-export: the calculator UI is shared by every /lib/calc tool, so the
// per-tool file only marks the client boundary.
export { default } from "../calc/calculator-client.js";
