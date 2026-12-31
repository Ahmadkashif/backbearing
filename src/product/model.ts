import { z } from "zod";
import { zoneOk } from "../engine/clock.ts";

export type SiteRow = { id: string; workspace_id: string; name: string; lat: number; lon: number; reach: number; zone: string };
export type AreaRow = { id: string; site_id: string; name: string; kind: Kind; x: number; y: number; width: number; notes: string; closed: number };
export type Cause = "open" | "area" | "elsewhere" | "unknown";
export type EventRow = { id: string; site_id: string; cause: Cause; cause_area: string | null; cause_name: string; wind_first: string; settled_by: string; settled_on: string; why: string; done: string; visit: string; updated_at: string; finished_at: string | null };
export type ReportRow = { id: string; site_id: string; event_id: string; at: number; exact: number; x: number; y: number; strength: number | null; smell: string; came: Came; ref: string; note: string; created_at: string };
export type ActivityRow = { id: string; site_id: string; area_id: string; starts: number; ends: number; what: string };

export const kinds = { face: "Working face", leachate: "Leachate", gas: "Gas system", cover: "Cover or soil work", compost: "Compost or yard waste", other: "Something else on the site" } as const;
export type Kind = keyof typeof kinds;
export const cames = { phone: "Phone or email", agency: "From the agency", link: "The neighbors' link", patrol: "Our own patrol", other: "Another way" } as const;
export type Came = keyof typeof cames;
export const strengths = ["", "1, barely there", "2, faint", "3, clear", "4, strong", "5, overpowering"];
export const smells = ["Garbage", "Rotten eggs", "Sour or vinegar", "Sewage", "Gas", "Compost", "Can't say"];
export const causes: Record<Cause, string> = { open: "Not settled yet", area: "One of our areas", elsewhere: "Not from this site", unknown: "Looked, not found" };
export const zones = ["America/New_York", "America/Chicago", "America/Denver", "America/Phoenix", "America/Los_Angeles", "America/Anchorage", "Pacific/Honolulu", "America/Puerto_Rico", "America/Toronto", "America/Winnipeg", "America/Edmonton", "America/Vancouver", "America/Halifax"];

const text = (max: number) => z.string().trim().max(max, `Keep it under ${max.toLocaleString("en-US")} letters`).default("");
const id = z.string().min(1).max(64), named = (what: string) => z.string().trim().min(1, `Give the ${what} a name`).max(80, "Keep the name under 80 letters");
const stamp = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Give the date and the time");
const lat = z.number({ error: "Give the latitude and longitude" }).min(-75, "That latitude is out of range").max(75, "That latitude is out of range"), lon = z.number({ error: "Give the latitude and longitude" }).min(-180, "That longitude is out of range").max(180, "That longitude is out of range");
export const NewSite = z.object({ name: named("site"), lat, lon, reach: z.number({ error: "Give the distance to the farthest edge" }).min(50, "The farthest edge is at least 165 feet from the middle").max(5000, "The farthest edge can be up to 3 miles from the middle"), zone: z.string().refine(zoneOk, "Pick a time zone") });
export const SiteChange = NewSite.partial();
const spot = { x: z.number({ error: "Mark the spot on the map" }), y: z.number({ error: "Mark the spot on the map" }) };
export const NewArea = z.object({ siteId: id, name: named("area"), kind: z.enum(Object.keys(kinds) as [Kind, ...Kind[]], "Pick a kind"), ...spot, width: z.number({ error: "Give the width" }).min(3, "The width is at least 10 feet").max(2000, "The width can be up to 6,500 feet"), notes: text(1000) });
export const AreaChange = NewArea.omit({ siteId: true, notes: true }).extend({ notes: z.string().trim().max(1000), closed: z.boolean() }).partial();
const strength = z.number().int().min(1).max(5).nullable().default(null), came = z.enum(Object.keys(cames) as [Came, ...Came[]], "Say how it came in");
export const NewReport = z.object({ siteId: id, at: stamp, exact: z.boolean({ error: "Say if the time is exact" }), ...spot, strength, smell: text(80), came, ref: text(80), note: text(2000) });
export const ReportChange = z.object({ at: stamp, exact: z.boolean(), ...spot, strength: strength.unwrap(), smell: z.string().trim().max(80), came, ref: z.string().trim().max(80), note: z.string().trim().max(2000), event: z.union([z.literal("own"), id]) }).partial();
export const ReportLines = z.object({ siteId: id, rows: z.array(NewReport.omit({ siteId: true })).min(1, "There is nothing to add").max(2000, "Bring in up to 2,000 reports at a time") });
/** What a neighbor may send. Nothing about who they are. */
export const Neighbor = z.object({ at: stamp, exact: z.boolean({ error: "Say if the time is exact" }), ...spot, strength, smell: text(80), note: text(500) });
export const WindLines = z.object({ siteId: id, onSite: z.boolean({ error: "Say where the wind was measured" }), rows: z.array(z.tuple([z.number().int(), z.number().min(0).max(360), z.number().min(0).max(75)])).min(1, "There is nothing to add").max(20_000, "Bring in up to 20,000 readings at a time") });
export const WindDay = z.object({ siteId: id, from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Give the first day"), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Give the last day") });
export const NewActivity = z.object({ siteId: id, areaId: id, starts: stamp, ends: stamp, what: z.string().trim().min(1, "Say what was going on").max(200) });
export const ActivityChange = NewActivity.omit({ siteId: true }).partial();
export const Settle = z.object({ cause: z.enum(["open", "area", "elsewhere", "unknown"], "Pick a cause"), areaId: id.nullable().default(null), by: text(80), why: text(2000), done: text(2000), visit: text(2000) })
  .refine((e) => e.cause === "open" || e.by, { message: "Write who settled it", path: ["by"] })
  .refine((e) => e.cause !== "area" || e.areaId, { message: "Pick the area", path: ["areaId"] });
