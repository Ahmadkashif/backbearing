import { notFound } from "next/navigation";
import { Oops } from "@/server/errors";
import { type Line, type Read } from "@/product/book";
import type { AreaRow, ReportRow, SiteRow } from "@/product/model";
import { wayBack } from "@/engine/join";
import { local, sayDay, sayTime } from "@/engine/clock";
import { BLUR, far } from "@/engine/geo";
import { halfFor, lettered, type Mark, type Way } from "@/client/map";
import { mph, compass } from "@/engine/geo";

/** Areas keep one letter wherever they are drawn. */
export const areaMarks = (areas: AreaRow[], best?: string | null): Mark[] => { const l = lettered(areas); return areas.map((a) => ({ id: a.id, x: a.x, y: a.y, width: a.width, mark: l.get(a.id)!, name: a.name, dim: !!a.closed, best: a.id === best })); };
export const reportMarks = (reports: ReportRow[], used?: string[]): Mark[] => reports.map((r, i) => ({ id: r.id, x: r.x, y: r.y, mark: String(i + 1), name: `Report ${i + 1}, ${far(Math.hypot(r.x, r.y))} from the middle of the site`, dim: !!used?.length && !used.includes(r.id) }));
export function picture(site: SiteRow, areas: AreaRow[], reports: ReportRow[], read: Read, tall = 0.75) {
  const { joined: j } = read, half = halfFor(reports, site.reach, tall), counted = reports.filter((r) => j.used.length === 0 || j.used.includes(r.id));
  const ways: Way[] = counted.map((r) => wayBack({ at: { x: r.x, y: r.y }, t: r.at, blur: BLUR }, read.wind, { far: Math.max(Math.hypot(r.x, r.y) + site.reach * 1.1, 300) }));
  const shown = areas.filter((a) => read.areas.some((x) => x.id === a.id));
  return { reach: site.reach, half, tall, areas: areaMarks(areas, j.first).filter((m) => shown.some((a) => a.id === m.id)), reports: reportMarks(reports, j.used), ways: ways.filter((w) => w.length > 1), wind: j.wind && { from: j.wind.from, text: j.wind.speed < 0.2 ? "Calm" : `${mph(j.wind.speed)} mph from the ${compass(j.wind.from)}` } };
}
export const span = (site: SiteRow, l: Pick<Line, "start" | "end">) => { const a = local(l.start, site.zone), b = local(l.end, site.zone); return a === b ? `${sayDay(a)}, ${sayTime(a)}` : a.slice(0, 10) === b.slice(0, 10) ? `${sayDay(a)}, ${sayTime(a)} to ${sayTime(b)}` : `${sayDay(a)}, ${sayTime(a)} to ${sayDay(b)}, ${sayTime(b)}`; };
/** In a page a record of someone else's, or one that is gone, is the "not found" page. */
export function found<T>(get: () => T): T { try { return get(); } catch (e) { if (e instanceof Oops && e.status === 404) notFound(); throw e; } }
