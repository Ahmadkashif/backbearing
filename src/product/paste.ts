/** Reads a pasted or opened table of wind readings or past reports. Runs in the browser. Bad rows come back with the reason. */
import { type Clock, instant, readTime } from "../engine/clock.ts";
import { compassOf, readSpot, type Spot, toMap } from "../engine/geo.ts";
import { type Came, cames } from "./model.ts";

export type Kind = "wind" | "reports";
export type Row = { at: number; cells: Record<string, string>; problem: string };
export const units = { mph: 0.44704, "m/s": 1, "km/h": 1 / 3.6, knots: 0.514444 } as const;
export type Unit = keyof typeof units;
export type How = { zone: string; clock: Clock; unit: Unit; zero: Spot };
const heads: Record<string, string[]> = {
  date: ["date", "day"], time: ["time", "timestamp", "date time", "datetime", "date/time", "date and time", "valid", "time at site", "reported", "clock"],
  direction: ["direction", "wind direction", "winddir", "wind dir", "dir", "wd", "drct", "from", "winddirection", "wind direction degrees"], speed: ["speed", "wind speed", "windspeed", "wind spd", "ws", "sknt", "avg speed", "wind speed mph"],
  place: ["place", "location", "lat lon", "coordinates", "place rounded to 100 m"], lat: ["lat", "latitude"], lon: ["lon", "lng", "long", "longitude"],
  exact: ["exact", "time is exact"], strength: ["strength", "intensity", "strength 1 to 5"], smell: ["smell", "odor", "odour", "description"], came: ["came", "came in", "received by", "how"], ref: ["ref", "reference", "number", "complaint number", "id"], note: ["note", "notes", "comment", "comments"],
};
export const columns: Record<Kind, string[]> = { wind: ["time", "direction", "speed"], reports: ["time", "place", "exact", "strength", "smell", "came", "ref", "note"] };

export function table(text: string): string[][] {
  const first = text.split(/\r?\n/).find((l) => l.trim()) ?? "", sep = first.includes("\t") ? "\t" : first.includes(";") && !first.includes(",") ? ";" : ",";
  const rows: string[][] = []; let row: string[] = [], cell = "", quoted = false;
  const end = () => { row.push(cell.trim()); cell = ""; };
  for (let k = 0; k < text.length; k++) {
    const c = text[k]!;
    if (quoted) { if (c === '"' && text[k + 1] === '"') { cell += '"'; k++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"' && !cell.trim()) { quoted = true; cell = ""; }
    else if (c === sep) end();
    else if (c === "\n") { end(); if (row.some(Boolean)) rows.push(row); row = []; }
    else if (c !== "\r") cell += c;
  }
  end(); if (row.some(Boolean)) rows.push(row);
  return rows;
}
const plain = (h: string) => h.toLowerCase().replace(/^\uFEFF/, "").replace(/\(.*?\)/g, "").replace(/[_.:*]/g, " ").replace(/\s+/g, " ").trim();
const blank = (s: string) => /^(|nan|null|na|n\/a|m|-+|-?9{3,4}(\.\d+)?|-?6999|7999)$/i.test(s.trim());
const number = (s: string) => { const t = s.replace(/[\s°]/g, "").replace(/(mph|m\/s|km\/h|kt|kts|knots|deg|degrees)$/i, ""); return t && Number.isFinite(+t) ? +t : null; };
export const directionOf = (s: string) => compassOf(s) ?? number(s);
const yes = (s: string) => (/^(y|yes|true|1|exact)$/i.test(s) ? true : /^(n|no|false|0|rough|about|)$/i.test(s) ? false : null);
export const cameOf = (s: string): Came | null => { const t = s.trim().toLowerCase(); if (!t) return "other"; const k = (Object.keys(cames) as Came[]).find((x) => x === t || cames[x].toLowerCase() === t); return k ?? (/phone|call|mail/.test(t) ? "phone" : /agency|state|county|district/.test(t) ? "agency" : /patrol|staff/.test(t) ? "patrol" : null); };

export function problem(kind: Kind, c: Record<string, string>, how: How): string {
  if (!c.time) return "The date and time are missing";
  const t = readTime(c.time); if (!t) return `"${c.time}" is not a date and time. Write it like 2026-03-14 06:40`;
  const at = instant(t, how.zone, kind === "wind" ? how.clock : "local"); if (at === null) return `${t.replace("T", " ")} did not exist at the site: the clocks jumped ahead then`;
  if (at > Date.now() + 86_400_000) return "That time has not come yet";
  if (kind === "wind") {
    const s = number(c.speed ?? ""); if (s === null || s < 0) return c.speed ? `"${c.speed}" is not a wind speed` : "The speed is missing";
    if (s * units[how.unit] > 75) return `${c.speed} ${how.unit} is more than any station here would read. Check the unit`;
    const d = directionOf(c.direction ?? ""); if (s > 0 && (d === null || d < 0 || d > 360)) return c.direction ? `"${c.direction}" is not a direction. Give degrees from 0 to 360, or letters like SSW` : "The direction is missing";
    return "";
  }
  const p = readSpot(c.place ?? ""); if (!p) return c.place ? `"${c.place}" is not a latitude and longitude` : "The place is missing";
  const m = toMap(p, how.zero); if (Math.hypot(m.x, m.y) > 16_000) return "That place is more than 10 miles from the site";
  if (yes(c.exact ?? "") === null) return `"${c.exact}" is not yes or no. Is the time exact?`;
  const s = c.strength ? number(c.strength) : null; if (c.strength && (s === null || s < 1 || s > 5 || s % 1)) return `"${c.strength}" is not a strength from 1 to 5`;
  if (cameOf(c.came ?? "") === null) return `"${c.came}" is not a way it came in. Write phone, agency, patrol or other`;
  for (const [k, n] of [["smell", 80], ["ref", 80], ["note", 2000]] as const) if ((c[k] ?? "").length > n) return `The ${k} is longer than ${n} letters`;
  return "";
}

/** With a header row the columns may come in any order. Readings the logger left empty are counted and passed over. */
export function read(kind: Kind, text: string, how: How): { rows: Row[]; empty: number } {
  const all = table(text), named = (r: string[]) => r.map((h) => Object.keys(heads).find((k) => heads[k]!.includes(plain(h))));
  // Loggers put a few lines of their own above the header.
  const top = all.slice(0, 6).findIndex((r) => named(r).filter(Boolean).length >= 2), headed = top >= 0, order = headed ? named(all[top]!) : columns[kind];
  const get = (r: string[], k: string) => r[order.indexOf(k)] ?? "";
  let empty = 0; const rows: Row[] = [];
  all.slice(headed ? top + 1 : 0).forEach((r, k) => {
    const cells = Object.fromEntries(columns[kind].map((c) => [c, get(r, c)]));
    if (order.includes("date")) cells.time = `${get(r, "date")} ${get(r, "time")}`.trim();
    if (kind === "reports" && !cells.place && order.includes("lat")) cells.place = `${get(r, "lat")}, ${get(r, "lon")}`;
    if (kind === "wind") {
      if (blank(cells.speed!) || (blank(cells.direction!) && number(cells.speed!) !== 0)) { empty++; return; }
      if (headed && !readTime(cells.time!) && !/\d/.test(cells.time!)) return; // the units line under a header
    }
    rows.push({ at: k + (headed ? top + 2 : 1), cells, problem: "" });
  });
  return { rows: check(kind, rows, how), empty };
}
export const check = (kind: Kind, rows: Row[], how: How): Row[] => rows.map((r) => ({ ...r, problem: problem(kind, r.cells, how) }));
/** What the server takes. Call these only with rows that have no problem. */
export const toWind = (rows: Row[], how: How): [number, number, number][] => rows.map(({ cells: c }) => { const s = number(c.speed!)! * units[how.unit]; return [instant(readTime(c.time!)!, how.zone, how.clock)!, (directionOf(c.direction!) ?? 0) % 360, +s.toFixed(3)]; });
export const toReports = (rows: Row[], how: How) => rows.map(({ cells: c }) => ({ at: readTime(c.time!)!, exact: yes(c.exact ?? "")!, ...toMap(readSpot(c.place!)!, how.zero), strength: c.strength ? number(c.strength) : null, smell: c.smell ?? "", came: cameOf(c.came ?? "")!, ref: c.ref ?? "", note: c.note ?? "" }));
