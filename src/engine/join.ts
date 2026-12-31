import { FLOOR, settled } from "./settings.ts";
import { type Area, type Point, pushes, type Report, trace, type Trace, type Wind } from "./trace.ts";

/** `exact`: the time is good to about five minutes. */
export type Smelled = Report & { id: string; exact: boolean };
export type Fit = { id: string; /** Reports it fits */ fits: number; /** Of the reports that count */ of: number; /** Place in the order, 1 first. Null when no order can be given */ order: number | null };
export type Why = "no-reports" | "no-wind" | "away" | "rough" | "one-report" | "one-spot" | "no-areas";
export type Joined = {
  /** Reports the answer rests on */ used: string[];
  /** Fits by area, best first when there is an order. Empty when the wind can't rule on them */ fits: Fit[];
  ordered: boolean;
  /** Why there is no order, or no answer */ why: Why | null;
  /** The first area in the order, only if it is clearly ahead, no area fits more reports, and it fits at least half of them */ first: string | null;
  /** When the lead is thin: the areas that are too close to call, best first */ close: string[];
  /** Mean wind over the hour before the reports, m/s, and where it came from */ wind: { from: number; speed: number; turning: boolean } | null;
  still: boolean;
  /** The reports are so far off that areas this near each other look alike */ distant: boolean;
};
/** In our test a first place this many times ahead of the second was right 17 of 17 times, a thinner lead 10 of 14. */
export const CLEAR = 4;
const MIN = 60_000;
export const hasWind = (wind: Wind[], t: number) => pushes(wind, t - settled.minutes * MIN, t).some(Boolean);

/** The mean of the pushes, as a direction and a speed. */
export function meanWind(wind: Wind[], from: number, to: number) {
  const p = pushes(wind, from, to).filter((x) => !!x); if (!p.length) return null;
  const x = p.reduce((a, b) => a + b.x, 0) / p.length, y = p.reduce((a, b) => a + b.y, 0) / p.length, run = p.reduce((a, b) => a + Math.hypot(b.x, b.y), 0) / p.length;
  return { from: ((Math.atan2(-x, -y) * 180) / Math.PI + 360) % 360, speed: run, turning: run > 0.2 && Math.hypot(x, y) < run * 0.7 };
}

/** Lays the reports of one smell event on top of each other. `onSite`: the wind was measured on the site. */
export function join(reports: Smelled[], areas: Area[], wind: Wind[], onSite: boolean): Joined {
  const none = (why: Why, more: Partial<Joined> = {}): Joined => ({ used: [], fits: [], ordered: false, why, first: null, close: [], wind: null, still: false, distant: false, ...more });
  if (!reports.length) return none("no-reports");
  const t = reports.map((r) => r.t), blew = meanWind(wind, Math.min(...t) - 60 * MIN, Math.max(...t)), still = !!blew && blew.speed < 0.5, seen = { wind: blew, still };
  const winded = reports.filter((r) => hasWind(wind, r.t));
  if (!winded.length) return none("no-wind", seen);
  if (!onSite) return none("away", seen);
  if (!areas.length) return none("no-areas", seen);
  const exact = winded.filter((r) => r.exact), used = exact.length ? exact : winded;
  const all = used.map((r) => trace(r, areas, wind, settled));
  const score = (i: number) => all.reduce((a, r) => a + Math.log(FLOOR + (1 - Math.min(0.5, FLOOR * areas.length)) * r[i]!.share), 0);
  // In our test the sensors stood about as far from the places as the places stood from each other.
  const mid = (n: number[]) => n.sort((a, b) => a - b)[Math.floor(n.length / 2)] ?? 0, apart = areas.flatMap((a, i) => areas.slice(i + 1).map((b) => Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y))), off = used.flatMap((r) => areas.map((a) => Math.hypot(a.at.x - r.at.x, a.at.y - r.at.y)));
  const distant = areas.length > 1 && mid(off) > 2 * mid(apart);
  const why: Why | null = !exact.length ? "rough" : exact.length < 2 ? "one-report" : new Set(exact.map((r) => `${r.at.x},${r.at.y}`)).size < 2 ? "one-spot" : null;
  const rows = areas.map((a, i) => ({ id: a.id, fits: all.filter((r) => r[i]!.fits).length, of: used.length, order: null as number | null, score: score(i) }));
  rows.sort((a, b) => (why ? b.fits - a.fits : b.score - a.score));
  if (!why) rows.forEach((r, k) => { r.order = k + 1; });
  const top = rows[0]!, most = Math.max(...rows.map((r) => r.fits)), holds = !why && areas.length > 1 && most > 0 && most * 2 >= top.of, clear = holds && top.fits === most && top.score - rows[1]!.score >= Math.log(CLEAR);
  const close = holds && !clear ? rows.filter((r) => r.fits === most || (r.fits > 0 && top.score - r.score < Math.log(CLEAR))).map((r) => r.id) : [];
  return { used: used.map((r) => r.id), fits: rows.map(({ score: _, ...r }) => r), ordered: !why, why, first: clear ? top.id : null, close, distant, ...seen };
}

/** The middle of the air's way back from a report, one point for each few minutes, for drawing. Ends where the wind record does. */
export function wayBack(report: Report, wind: Wind[], { far = 6000, minutes = settled.back } = {}): (Point & { wide: number })[] {
  const push = pushes(wind, report.t - minutes * MIN, report.t); let { x, y } = report.at, path = 0; const out = [{ x, y, wide: report.blur ?? 0 }];
  for (let k = push.length - 1, age = 1; k >= 0; k--, age++) {
    const p = push[k]; if (!p) break;
    x -= p.x * 60; y -= p.y * 60; path += Math.hypot(p.x, p.y) * 60;
    out.push({ x, y, wide: Math.sqrt((settled.spread * path) ** 2 + (settled.wander * age * 60) ** 2 + (report.blur ?? 0) ** 2) });
    if (path > far) break;
  }
  return out;
}
export const traceOne = (r: Report, areas: Area[], wind: Wind[]): Trace[] => trace(r, areas, wind, settled);
