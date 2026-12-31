import { compass, mph } from "./geo.ts";
import type { Joined } from "./join.ts";

const list = (n: string[]) => (n.length < 2 ? (n[0] ?? "") : `${n.slice(0, -1).join(", ")} and ${n.at(-1)}`);
const many = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
/** The answer in one or two sentences. Never "source", never a percentage. */
export function headline(j: Joined, name: (id: string) => string): string {
  const fit = j.fits.filter((f) => f.fits > 0);
  if (j.why === "no-reports") return "There are no reports in this event.";
  if (j.why === "no-wind") return "There is no wind on record for the time of these reports, so nothing can be said about where the air came from.";
  if (j.why === "away") return "The wind here was not measured on your site, so it can't rule any area in or out.";
  if (j.why === "no-areas") return "No areas are mapped on this site yet.";
  if (!fit.length) return `The wind doesn't fit any of your mapped areas for ${j.used.length === 1 ? "this report" : "these reports"}.`;
  if (j.first) return `${name(j.first)} fits these reports best. The wind fits it for ${j.fits[0]!.fits} of ${many(j.fits[0]!.of, "report")}.`;
  if (j.close.length > 1) return `It is too close to call between ${list(j.close.map(name))}.`;
  if (j.close.length === 1) { const f = j.fits.find((x) => x.id === j.close[0])!; return `${name(f.id)} fits ${f.fits} of ${many(f.of, "report")}, but it is not clearly ahead.`; }
  if (j.ordered && j.fits.length > 1) return `No mapped area fits even half of these ${j.used.length} reports.`;
  return `The wind fits ${list(fit.map((f) => name(f.id)))}${j.used.length > 1 ? " for some or all of the reports" : ""}.`;
}
/** What the reader has to know next to the answer. */
export function cautions(j: Joined, all: number): string[] {
  const out: string[] = [], left = all - j.used.length;
  if (j.why === "one-report") out.push("One report can't put areas in order. In our test a single report picked the right place less than half the time. It can only rule areas in or out.");
  if (j.why === "one-spot") out.push("All these reports come from the same spot, so they can't put areas in order. A report from somewhere else would help.");
  if (j.why === "rough") out.push("No report has an exact time, so the areas are not in order. The wind can turn within minutes.");
  if (j.why === "away") out.push("In our test, wind from an airport about 12 miles away missed the right place about seven times in ten. Bring in your own station's file for this day.");
  if (j.used.length && j.ordered && left > 0) out.push(`${many(left, "report")} ${left === 1 ? "is" : "are"} left out, for a rough time or missing wind.`);
  if (j.distant) out.push("The reports are far off compared with the distance between your areas, so the wind can hardly tell those apart. Reports from near the fence say more.");
  if (j.still) out.push("The air was nearly still. Its direction says little, and smell can pool and drift downhill.");
  else if (j.wind?.turning) out.push("The wind turned a lot in the hour before. Every area is less certain.");
  return out;
}
export const sayWind = (w: Joined["wind"]) => (w ? (w.speed < 0.2 ? "calm" : `from the ${compass(w.from)} at ${mph(w.speed)} mph`) : "not on record");
export { list, many };
