import { instant, local } from "../engine/clock.ts";
import { BLUR, rounded } from "../engine/geo.ts";
import { join, type Joined, type Smelled } from "../engine/join.ts";
import type { Area, Point, Wind } from "../engine/trace.ts";
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import type { Finished } from "./finished.ts";
import type { Scoped } from "../server/scoped.ts";
import type { ActivityRow, AreaRow, EventRow, ReportRow, SiteRow } from "./model.ts";

/** The part of a workspace these functions need, so that a neighbor's link can use them too. */
export type Shop = { id: string; data: Scoped };
const HOUR = 3_600_000;
/** Reports closer than this in time start out in the same event. */
export const GAP = 2 * HOUR;

export const getSites = (ws: Shop) => ws.data.list<SiteRow>("site", { order: "name" });
export const getSite = (ws: Shop, id: string) => ws.data.get<SiteRow>("site", id, "That site");
export const getAreas = (ws: Shop, site: string) => ws.data.list<AreaRow>("area", { where: { site_id: site }, order: "name" });
export const getActivity = (ws: Shop, site: string) => ws.data.list<ActivityRow>("activity", { where: { site_id: site }, order: "starts", desc: true, limit: 500 });
export const getReports = (ws: Shop, site: string) => ws.data.list<ReportRow>("report", { where: { site_id: site }, order: "at", desc: true, limit: 20_000 });
export const eventReports = (ws: Shop, event: string) => ws.data.list<ReportRow>("report", { where: { event_id: event }, order: "at", limit: 5000 }).sort(inOrder);
/** Reports of the same minute keep the same number on every page. */
const inOrder = (a: ReportRow, b: ReportRow) => a.at - b.at || (a.id < b.id ? -1 : 1);

export type WindRow = { at: number; blew_from: number; speed: number; on_site: number };
export const windBetween = (ws: Shop, site: string, from: number, to: number) => db().prepare("select at, blew_from, speed, on_site from wind where workspace_id = ? and site_id = ? and at between ? and ? order by at").all(ws.id, site, from, to) as WindRow[];
export const windSpan = (ws: Shop, site: string) => db().prepare("select count(*) n, min(at) first, max(at) last, sum(on_site) ours from wind where workspace_id = ? and site_id = ?").get(ws.id, site) as { n: number; first: number | null; last: number | null; ours: number | null };
export const asWind = (rows: WindRow[]): Wind[] => rows.map((w) => ({ t: w.at, from: w.blew_from, speed: w.speed }));
export const asArea = (a: AreaRow): Area => ({ id: a.id, at: { x: a.x, y: a.y }, half: a.width / 2 });
export const asSmelled = (r: ReportRow): Smelled => ({ id: r.id, at: { x: r.x, y: r.y }, t: r.at, blur: BLUR, exact: !!r.exact });

export type Read = { joined: Joined; wind: Wind[]; onSite: boolean; areas: AreaRow[] };
/** Everything the event page, the agency's page and the log say about the wind comes from here. */
export function readEvent(ws: Shop, reports: ReportRow[], areas: AreaRow[], event: Pick<EventRow, "cause_area">): Read {
  const t = reports.map((r) => r.at), rows = reports.length ? windBetween(ws, reports[0]!.site_id, Math.min(...t) - 4 * HOUR, Math.max(...t)) : [];
  // One reading from elsewhere is enough to make the whole answer one from elsewhere.
  const near = rows.filter((w) => reports.some((r) => w.at <= r.at && w.at > r.at - 3 * HOUR)), onSite = near.every((w) => w.on_site);
  const live = areas.filter((a) => !a.closed || a.id === event.cause_area), wind = asWind(rows);
  return { joined: join(reports.map(asSmelled), live.map(asArea), wind, onSite), wind, onSite, areas: live };
}
/** What the log says was going on in each area in the hours around the reports. */
export function goingOn(ws: Shop, site: string, reports: ReportRow[]): ActivityRow[] {
  if (!reports.length) return [];
  const t = reports.map((r) => r.at);
  return db().prepare("select * from activity where workspace_id = ? and site_id = ? and starts <= ? and ends >= ? order by starts").all(ws.id, site, Math.max(...t), Math.min(...t) - HOUR) as ActivityRow[];
}

/** The first event settled once whose hours touch this stretch of time. `lead` is how far before its first report an event looks. */
export const settledIn = (ws: Shop, site: string, from: number, to: number, lead = HOUR) => db().prepare("select e.id, e.finished_at from event e join report r on r.event_id = e.id where e.workspace_id = ? and e.site_id = ? and e.finished_at is not null group by e.id having max(r.at) >= ? and min(r.at) - ? <= ? order by min(r.at) limit 1").get(ws.id, site, from, lead, to) as (Finished & { id: string }) | undefined;

export function when(site: SiteRow, text: string) {
  const t = instant(text, site.zone);
  if (t === null) throw new Oops(400, "That time did not exist at the site. Check the date, and the hour the clocks changed.");
  return t;
}
const near = (site: SiteRow, p: Point) => { if (!(Math.hypot(p.x, p.y) <= 16_000)) throw new Oops(400, "That spot is more than 10 miles from the site. Check the place."); return rounded(p); };
export function insideSite(site: SiteRow, p: Point) {
  if (Math.hypot(p.x, p.y) > site.reach) throw new Oops(400, "That spot is outside your site. Only areas on your own site can be mapped.");
}
/** The event with a report within two hours of this one, or a new one. A settled event is never changed by a new report. */
function eventFor(ws: Shop, site: string, at: number, not?: string): string {
  const row = db().prepare("select r.event_id id from report r join event e on e.id = r.event_id where r.workspace_id = ? and r.site_id = ? and r.at between ? and ? and e.cause = 'open' and r.event_id is not ? order by abs(r.at - ?) limit 1").get(ws.id, site, at - GAP, at + GAP, not ?? null, at) as { id: string } | undefined;
  return row?.id ?? ws.data.insert<EventRow>("event", { site_id: site }).id;
}
export type Given = { at: string; exact: boolean; x: number; y: number; strength: number | null; smell: string; came: string; ref: string; note: string };
export function addReport(ws: Shop, site: SiteRow, g: Given): ReportRow {
  const at = when(site, g.at);
  if (at > Date.now() + 5 * 60_000) throw new Oops(400, "That time has not come yet.");
  return ws.data.insert<ReportRow>("report", { ...g, ...near(site, g), at, site_id: site.id, event_id: eventFor(ws, site.id, at) });
}
export function changeReport(ws: Shop, old: ReportRow, c: Partial<Given> & { event?: string }): ReportRow {
  const site = getSite(ws, old.site_id), { event, at, x, y, ...rest } = c, set: Record<string, unknown> = { ...rest };
  if (at !== undefined) { set.at = when(site, at); if ((set.at as number) > Date.now() + 5 * 60_000) throw new Oops(400, "That time has not come yet."); }
  if (x !== undefined || y !== undefined) Object.assign(set, near(site, { x: x ?? old.x, y: y ?? old.y }));
  if (event === "own") set.event_id = ws.data.insert<EventRow>("event", { site_id: site.id }).id;
  else if (event) { if (ws.data.get<EventRow>("event", event, "That event").site_id !== site.id) throw new Oops(400, "That event is on another site."); set.event_id = event; }
  const row = ws.data.update<ReportRow>("report", old.id, set);
  tidy(ws, old.event_id);
  return row;
}
/** An event with no reports left goes. */
export function tidy(ws: Shop, event: string) { if (!db().prepare("select 1 from report where workspace_id = ? and event_id = ?").get(ws.id, event)) db().prepare("delete from event where workspace_id = ? and id = ?").run(ws.id, event); }

export type Line = { event: EventRow; reports: ReportRow[]; read: Read; start: number; end: number };
/** Events of a site, newest first, each with its reading. */
export function getLines(ws: Shop, site: string): Line[] {
  const areas = getAreas(ws, site), events = new Map(ws.data.list<EventRow>("event", { where: { site_id: site }, limit: 5000 }).map((e) => [e.id, e])), by = Map.groupBy(getReports(ws, site), (r) => r.event_id);
  return [...by].flatMap(([id, rs]) => { const event = events.get(id); if (!event) return []; const reports = rs.toSorted(inOrder); return [{ event, reports, read: readEvent(ws, reports, areas, event), start: reports[0]!.at, end: reports.at(-1)!.at }]; });
}

export type Patterns = {
  months: { key: string; reports: number }[]; hours: number[]; winds: number[]; calm: number; noWind: number;
  causes: { name: string; events: number }[]; settled: number; open: number;
  /** Events settled on an area where the wind had put one first */ judged: number; agreed: number;
};
export function patterns(site: SiteRow, lines: Line[]): Patterns {
  const months = new Map<string, number>(), hours = Array(24).fill(0) as number[], winds = Array(8).fill(0) as number[], causes = new Map<string, number>(); let calm = 0, noWind = 0, judged = 0, agreed = 0, settled = 0;
  for (const l of lines) {
    for (const r of l.reports) { const t = local(r.at, site.zone); months.set(t.slice(0, 7), (months.get(t.slice(0, 7)) ?? 0) + 1); hours[+t.slice(11, 13)]!++; }
    const w = l.read.joined.wind; if (!w) noWind++; else if (w.speed < 0.5) calm++; else winds[Math.round(w.from / 45) % 8]!++;
    if (l.event.cause === "open") continue;
    settled++;
    const name = l.event.cause === "area" ? l.event.cause_name : l.event.cause === "elsewhere" ? "Not from this site" : "Not found"; causes.set(name, (causes.get(name) ?? 0) + 1);
    if (l.event.wind_first && l.event.cause !== "unknown") { judged++; if (l.event.cause === "area" && l.event.wind_first === l.event.cause_area) agreed++; }
  }
  const keys = [...months.keys()].sort(), all: { key: string; reports: number }[] = [];
  if (keys.length) for (let [y, m] = keys.at(-1)!.split("-").map(Number) as [number, number], k = 0; k < 12; k++, m--) { if (!m) { m = 12; y--; } const key = `${y}-${String(m).padStart(2, "0")}`; all.unshift({ key, reports: months.get(key) ?? 0 }); }
  return { months: all, hours, winds, calm, noWind, causes: [...causes].map(([name, events]) => ({ name, events })).sort((a, b) => b.events - a.events), settled, open: lines.length - settled, judged, agreed };
}
