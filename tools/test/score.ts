/** node tools/test/score.ts 22 | 24 [airport.csv]. PRODUCT={"back":90} changes a setting, for the checks listed in SPLIT.md. The 2024 week is scored once, with the settings below frozen. */
import { readFileSync } from "node:fs";
import { trace, type Settings, type Trace } from "../../src/engine/trace.ts";
import { week, type Case } from "./cases.ts";
const FROZEN: Settings = { spread: 0.3, wander: 0.4, minutes: 5, thin: 1, near: 1, back: 20, ...(process.env.PRODUCT ? JSON.parse(process.env.PRODUCT) : {}) }, FLOOR = 0.02;
const w = week(process.argv[2] as "22" | "24");
const airport = process.argv[3]; // the same reports, with the wind of the nearest airport, about 20 km away
if (airport) w.wind = readFileSync(airport, "utf8").trim().split("\n").slice(1).map((l) => l.split(",")).filter((r) => r[2] && r[3]).map((r) => ({ t: Date.parse(`${r[1]!.replace(" ", "T")}Z`), from: +r[2]!, speed: +r[3]! * 0.514444 }));
const n = w.cases.length, groups = [...Map.groupBy(w.cases, (c) => c.release).values()];
const deg = (dx: number, dy: number) => ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360, off = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
const best = (f: (id: string) => number) => w.areas.map((a) => a.id).toSorted((a, b) => f(b) - f(a))[0]!;
const area = (id: string) => w.areas.find((a) => a.id === id)!.at;
const blew = new Map(w.cases.map((c) => [c, w.wind.findLast((x) => x.t < c.report.t)!.from]));
const lineOff = (c: Case, id: string) => off(deg(area(id).x - c.report.at.x, area(id).y - c.report.at.y), blew.get(c)!);
const far = (c: Case, id: string) => Math.hypot(area(id).x - c.report.at.x, area(id).y - c.report.at.y);
const traces = new Map<Case, Trace[]>(w.cases.map((c) => [c, trace(c.report, w.areas, w.wind, FROZEN)]));
const of = (c: Case, id: string) => traces.get(c)!.find((t) => t.id === id)!;
const range = (judge: (c: Case) => boolean) => {
  const good = new Set(w.cases.filter(judge)), ok = (c: Case) => good.has(c); // spread of the result if other releases had been drawn
  let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), v: number[] = [];
  for (let i = 0; i < 2000; i++) { let a = 0, b = 0; for (let k = 0; k < groups.length; k++) for (const c of groups[Math.floor(r() * groups.length)]!) { b++; if (ok(c)) a++; } v.push(a / b); }
  v.sort((a, b) => a - b); return `${Math.round(v[50]! * 100)} to ${Math.round(v[1949]! * 100)}%`;
};
const say = (name: string, ok: (c: Case) => boolean) => { const k = w.cases.filter(ok).length; console.log(name.padEnd(44), `${k} of ${n}`, `${Math.round((k / n) * 100)}%`, `(${range(ok)})`); };
console.log(`20${process.argv[2]}${airport ? ", airport wind" : ""}: ${n} reports, ${groups.length} releases`);
say("Traced: right place first", (c) => best((id) => of(c, id).share) === c.place);
say("Upwind line: right place first", (c) => best((id) => -lineOff(c, id)) === c.place);
say("Nearest: right place first", (c) => best((id) => -far(c, id)) === c.place);
say("Traced: right place among the fits", (c) => of(c, c.place).fits);
say("Within 45 degrees of upwind: right place in", (c) => lineOff(c, c.place) <= 45);
console.log("Places called a fit, of 5:", (w.cases.reduce((a, c) => a + traces.get(c)!.filter((t) => t.fits).length, 0) / n).toFixed(2), " within 45 degrees:", (w.cases.reduce((a, c) => a + w.areas.filter((x) => lineOff(c, x.id) <= 45).length, 0) / n).toFixed(2));
console.log("Reports where nothing fits:", w.cases.filter((c) => !traces.get(c)!.some((t) => t.fits)).length);
const hit = (g: Case[], f: (c: Case, id: string) => number) => best((id) => g.reduce((a, c) => a + f(c, id), 0)) === g[0]!.place;
for (const [name, gs] of [["All releases", groups], ["Releases with 3 or more reports", groups.filter((g) => g.length > 2)], ["Releases with 1 or 2 reports", groups.filter((g) => g.length < 3)]] as const)
  console.log(name, gs.length, "| together, traced", gs.filter((g) => hit(g, (c, id) => Math.log(FLOOR + (1 - FLOOR * w.areas.length) * of(c, id).share))).length, "| upwind line", gs.filter((g) => hit(g, (c, id) => -lineOff(c, id))).length, "| nearest", gs.filter((g) => hit(g, (c, id) => -far(c, id))).length);
for (const [lo, hi] of [[0, 0.3], [0.3, 0.5], [0.5, 0.7], [0.7, 1.01]] as const) { const s = w.cases.filter((c) => { const m = Math.max(...traces.get(c)!.map((t) => t.share)); return m >= lo && m < hi; }); console.log(`Top share ${lo} to ${hi}:`, s.length, "right", s.filter((c) => best((id) => of(c, id).share) === c.place).length); }
