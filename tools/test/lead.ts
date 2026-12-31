/** How often the first place is right when its lead over the second is thin or clear. Looked at on both weeks after the scoring, so it is a check and not a test. */
import { join } from "../../src/engine/join.ts";
import { FLOOR, settled } from "../../src/engine/settings.ts";
import { trace } from "../../src/engine/trace.ts";
import { week } from "./cases.ts";
const rows: [string, number, boolean, number, number][] = [];
for (const y of ["22", "24"] as const) { const w = week(y); for (const g of Map.groupBy(w.cases, (c) => c.release).values()) {
  const j = join(g.map((c, i) => ({ id: String(i), exact: true, ...c.report })), w.areas, w.wind, true);
  const s = w.areas.map((a, i) => ({ id: a.id, v: g.reduce((n, c) => n + Math.log(FLOOR + (1 - FLOOR * w.areas.length) * trace(c.report, w.areas, w.wind, settled)[i]!.share), 0) })).sort((a, b) => b.v - a.v);
  rows.push([y, g.length, s[0]!.id === g[0]!.place, Math.exp(s[0]!.v - s[1]!.v), j.first ? (j.first === g[0]!.place ? 1 : 0) : -1]);
} }
for (const [lo, hi] of [[1, 1.5], [1.5, 2], [2, 4], [4, 1e9]] as const) { const r = rows.filter((x) => x[3] >= lo && x[3] < hi); console.log(`Lead ${lo} to ${hi > 1e6 ? "more" : hi} times: ${r.filter((x) => x[2]).length} of ${r.length} right`); }
const two = rows.filter((x) => x[1] > 1); console.log(`Two or more reports: ${two.filter((x) => x[2]).length} of ${two.length} right. One report: ${rows.filter((x) => x[1] === 1 && x[2]).length} of ${rows.filter((x) => x[1] === 1).length}`);
for (const y of ["22", "24"]) { const r = two.filter((x) => x[0] === y); console.log(`20${y}, clear in the product: ${r.filter((x) => x[4] >= 0).length} of ${r.length}, right ${r.filter((x) => x[4] === 1).length}`); }
