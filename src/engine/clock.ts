/** Local clock times to one instant and back, with summer time. No library: the browser and Node know the zones. */
const parts = new Map<string, Intl.DateTimeFormat>();
const wall = (t: number, zone: string) => {
  let f = parts.get(zone); if (!f) parts.set(zone, (f = new Intl.DateTimeFormat("en-CA", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })));
  const p = Object.fromEntries(f.formatToParts(t).map((x) => [x.type, x.value])); return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
};
export const zoneOk = (zone: string) => { try { wall(0, zone); return true; } catch { return false; } };
/** "2026-07-04T06:15" at the site */
export const local = (t: number, zone: string) => wall(t, zone);
const offset = (t: number, zone: string) => Date.parse(`${wall(t, zone)}:00Z`) - Math.floor(t / 60_000) * 60_000;
export type Clock = "local" | "standard" | "utc";
/** Station loggers often stay on standard time all year. In the hour that comes twice in the fall the first one is taken. */
export function instant(text: string, zone: string, clock: Clock = "local"): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(text); if (!m) return null;
  const t = Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00Z`); if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 16) !== `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}`) return null;
  if (clock === "utc") return t;
  if (clock === "standard") { const y = +m[1]!; return t - Math.min(offset(Date.UTC(y, 0, 1), zone), offset(Date.UTC(y, 6, 1), zone)); }
  const early = t - offset(t - 86_400_000, zone), late = t - offset(t + 86_400_000, zone), a = Math.min(early, late), b = Math.max(early, late);
  return local(a, zone) === text.slice(0, 16).replace(" ", "T") ? a : local(b, zone) === text.slice(0, 16).replace(" ", "T") ? b : null;
}
/** Dates as loggers and spreadsheets write them, made into "2026-07-04T06:15". Month comes first when both are possible. */
export function readTime(s: string): string | null {
  const t = s.trim(); let y: number, mo: number, d: number, rest: string;
  let m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})[T ]+(.+)$/.exec(t);
  if (m) [y, mo, d, rest] = [+m[1]!, +m[2]!, +m[3]!, m[4]!];
  else if ((m = /^(\d{1,2})[-/](\d{1,2})[-/](\d{2}|\d{4})[ T]+(.+)$/.exec(t))) [mo, d, y, rest] = [+m[1]!, +m[2]!, +m[3]! + (m[3]!.length === 2 ? 2000 : 0), m[4]!];
  else return null;
  const c = /^(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?\s*(am|pm)?\s*(z)?$/i.exec(rest!.trim()); if (!c) return null;
  let h = +c[1]!; const ap = c[3]?.toLowerCase(); if (ap) { if (h < 1 || h > 12) return null; h = (h % 12) + (ap === "pm" ? 12 : 0); }
  if (h > 23 || +c[2]! > 59 || mo < 1 || mo > 12 || d < 1 || d > new Date(Date.UTC(y, mo, 0)).getUTCDate()) return null;
  const two = (n: number) => String(n).padStart(2, "0"); return `${y}-${two(mo)}-${two(d)}T${two(h)}:${c[2]}`;
}
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const sayDay = (l: string) => `${months[+l.slice(5, 7) - 1]} ${+l.slice(8, 10)}, ${l.slice(0, 4)}`;
export const sayTime = (l: string) => { const h = +l.slice(11, 13); return `${h % 12 || 12}:${l.slice(14, 16)} ${h < 12 ? "am" : "pm"}`; };
export const month = (n: number) => months[n]!;
