import { trace, type Settings } from "../../src/engine/trace.ts";
import { week } from "./cases.ts";
const w = week("22"); console.log("2022: reports", w.cases.length, "from", w.releases, "releases", Object.entries(Object.groupBy(w.cases, (c) => c.place)).map(([k, v]) => `${k} ${v!.length}`).join(", "));
const out: [string, number, number, number, Settings][] = [];
for (const spread of [0.1, 0.2, 0.3, 0.4, 0.5]) for (const wander of [0, 0.2, 0.4]) for (const minutes of [5, 10, 15]) for (const thin of [0, 0.5, 1]) {
  const s = { spread, wander, minutes, thin, near: 1, back: 20 }; let top = 0, p = 0; const miss: number[] = [];
  for (const c of w.cases) { const t = trace(c.report, w.areas, w.wind, s), me = t.find((x) => x.id === c.place)!; if (t.every((x) => x.id === c.place || x.share < me.share)) top++; p += Math.log(Math.max(me.share, 0.01)); miss.push(me.miss); }
  miss.sort((a, b) => a - b); out.push([JSON.stringify([spread, wander, minutes, thin]), top / w.cases.length, p / w.cases.length, miss[Math.floor(miss.length * 0.9)]!, s]);
}
out.sort((a, b) => b[2] - a[2]); for (const o of out.slice(0, 12)) console.log(o[0], "first", o[1].toFixed(3), "log", o[2].toFixed(3), "90% within", o[3].toFixed(2));
console.log("most first", out.toSorted((a, b) => b[1] - a[1]).slice(0, 4).map((o) => `${o[0]} ${o[1].toFixed(3)}`).join("  "));
const deg = (dx: number, dy: number) => ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360, off = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
let line = 0, near = 0; for (const c of w.cases) { const k = w.wind.findLast((x) => x.t < c.report.t)!, r = c.report.at; const b = (f: (a: (typeof w.areas)[0]) => number) => w.areas.toSorted((a, z) => f(a) - f(z))[0]!.id; if (b((a) => off(deg(a.at.x - r.x, a.at.y - r.y), k.from)) === c.place) line++; if (b((a) => Math.hypot(a.at.x - r.x, a.at.y - r.y)) === c.place) near++; }
console.log("upwind line", (line / w.cases.length).toFixed(3), "nearest", (near / w.cases.length).toFixed(3));
