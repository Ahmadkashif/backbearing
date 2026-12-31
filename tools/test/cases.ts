import { readFileSync } from "node:fs";
import type { Area, Report, Wind } from "../../src/engine/trace.ts";
const D = process.env.DATA ?? ".", LAT = 40.5958, LON = -105.1399, KX = 111320 * Math.cos((LAT * Math.PI) / 180), KY = 110950;
const csv = (f: string) => { const [h, ...r] = readFileSync(`${D}/${f}`, "utf8").replaceAll("\r", "").replaceAll('"', "").replace(/^\uFEFF/, "").trim().split("\n").map((l) => l.split(",")); return r.map((v) => Object.fromEntries(h!.map((k, i) => [k, v[i]!]))); };
const at = (r: Record<string, string>) => ({ x: (+r.lon! - LON) * KX, y: (+r.lat! - LAT) * KY });
export type Case = { sensor: string; release: number; place: string; report: Report };
export type Week = { cases: Case[]; areas: Area[]; wind: Wind[]; releases: number };
const OVER = 1; // ppm above background that counts as noticed
export function week(year: "22" | "24"): Week {
  const old = year === "22", folder = old ? "dlq/DLQ-main/input_data" : "mdlq/MDLQ-main/input_data";
  const areas = csv(`${folder}/source_locations.csv`).map((r) => ({ id: r.name === "Tanks" ? "Tank" : r.name!, at: at(r), half: 3 })), sensors = csv(`${folder}/sensor_locations.csv`);
  const rows = csv(`m${year}.csv`), T = rows.map((r) => Date.parse(r.t!)), wind = rows.flatMap((r, i) => (r.wd && r.ws ? [{ t: T[i]!, from: +r.wd, speed: +r.ws }] : []));
  const code: Record<string, string> = { "4T": "Tank", "5W": "Wellhead.East", "4W": "Wellhead.West", "5S": "Separator.East", "4S": "Separator.West" };
  const rel = (old ? csv("l22.csv").map((r) => ({ a: Date.parse(r.tc_ExpStartDatetime!), b: Date.parse(r.tc_ExpEndDatetime!), place: code[r.tc_EquipmentGroupID!]! })) : csv("r24.csv").map((r) => ({ a: Date.parse(`${r.start}Z`), b: Date.parse(`${r.end}Z`), place: r.place === "Tanks" ? "Tank" : r.place! }))).filter((r) => r.b > T[0]! && r.a < T.at(-1)!);
  const cases: Case[] = [], used = new Set<number>();
  for (const s of sensors) {
    const v = rows.map((r) => (r[s.name!] ? +r[s.name!]! : NaN));
    const mean = v.map((_, i) => { const w = v.slice(Math.max(0, i - 4), i + 1).filter(Number.isFinite); return w.length > 2 ? w.reduce((a, b) => a + b, 0) / w.length : NaN; });
    const base = (i: number) => { const w = v.slice(Math.max(0, i - 90), i + 90).filter(Number.isFinite).sort((a, b) => a - b); return w[Math.floor(w.length / 10)] ?? NaN; };
    rel.forEach((r, n) => {
      for (let i = 0; i < T.length; i++) {
        if (T[i]! < r.a + 5 * 60_000 || T[i]! > r.b) continue;
        if (!(mean[i]! - base(i) >= OVER)) continue;
        // Only one place may be releasing, now and in the 15 minutes before.
        if (!rel.some((o, m) => m !== n && o.a <= T[i]! && o.b >= T[i]! - 15 * 60_000)) { cases.push({ sensor: s.name!, release: n, place: r.place, report: { at: at(s), t: T[i]! + 60_000 } }); used.add(n); }
        break;
      }
    });
  }
  return { cases, areas, wind, releases: used.size };
}
