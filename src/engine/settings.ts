import type { Settings } from "./trace.ts";
/** Settled on one week of controlled gas releases in 2022, scored on one week of 2024. See docs/METHOD.md. `back` was lengthened for the size of a landfill. */
export const settled: Settings = { spread: 0.3, wander: 0.4, minutes: 5, thin: 1, near: 1, back: 90 };
export const FLOOR = 0.02;
