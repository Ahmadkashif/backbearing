import { local } from "../engine/clock.ts";
import { compass, mph, showSpot, toSpot } from "../engine/geo.ts";
import type { Line } from "./book.ts";
import { cames, causes, type SiteRow } from "./model.ts";

/** One row for each report, as agencies ask for it: time, place, wind, what was found. */
export function logRows(site: SiteRow, lines: Line[]) {
  const names = ["event", "time_at_site", "time_is_exact", "place_rounded_to_100_m", "strength_1_to_5", "smell", "came_in", "reference", "note", "wind_from", "wind_mph", "wind_measured_on_site", "areas_the_wind_fits", "settled_as", "settled_by", "settled_on", "why", "what_was_done"];
  const rows = lines.toReversed().flatMap((l) => l.reports.map((r) => {
    const w = l.read.joined.wind, name = new Map(l.read.areas.map((a) => [a.id, a.name]));
    return {
      event: local(l.start, site.zone).replace("T", " "), time_at_site: local(r.at, site.zone).replace("T", " "), time_is_exact: r.exact ? "yes" : "no", place_rounded_to_100_m: showSpot(toSpot(r, site)), strength_1_to_5: r.strength ?? "", smell: r.smell, came_in: cames[r.came], reference: r.ref, note: r.note,
      wind_from: w ? compass(w.from) : "", wind_mph: w ? mph(w.speed) : "", wind_measured_on_site: w ? (l.read.onSite ? "yes" : "no") : "",
      areas_the_wind_fits: l.read.joined.fits.filter((f) => f.fits).map((f) => `${name.get(f.id)} (${f.fits} of ${f.of} reports)`).join("; "),
      settled_as: l.event.cause === "area" ? l.event.cause_name : causes[l.event.cause], settled_by: l.event.settled_by, settled_on: l.event.settled_on, why: l.event.why, what_was_done: l.event.done,
    };
  }));
  return { names, rows };
}
