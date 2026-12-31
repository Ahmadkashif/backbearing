import { inflateSync } from "node:zlib";
import { expect, test } from "vitest";
import { db } from "@/server/db";
import { local } from "@/engine/clock";
import { cames, kinds, smells, zones } from "@/product/model";
import { Browser, type Person, signUp } from "./helpers";
import { site } from "./isolation-cases";

/** The words of a PDF made by pdf-lib: letters stand as hex inside squeezed streams. */
async function words(p: Person, event: string) {
  const res = await p.get(`/api/events/${event}/paper`); expect([res.status, res.headers.get("content-type")]).toEqual([200, "application/pdf"]);
  const raw = Buffer.from(await res.arrayBuffer()), s = raw.toString("latin1"), out: string[] = [];
  for (const m of s.matchAll(/stream\r?\n/g)) { const from = m.index + m[0].length; try { out.push(...[...inflateSync(raw.subarray(from, s.indexOf("endstream", from))).toString("latin1").matchAll(/<([0-9A-F]+)> Tj/g)].map((x) => Buffer.from(x[1]!, "hex").toString("latin1"))); } catch { /* a stream of another kind */ } }
  return out.join(" ");
}
const D = "2026-03-14";
async function start() {
  const p = await signUp("Ridge County"), s = (await p.ok("POST", "/api/sites", site("Kettle Ridge"))).site as { id: string };
  const area = async (name: string, x: number, y: number, kind = "other") => (await p.ok("POST", "/api/areas", { siteId: s.id, name, kind, x, y, width: 80 })).area as { id: string };
  const report = async (time: string, x: number, y: number, more = {}) => (await p.ok("POST", "/api/reports", { siteId: s.id, at: `${D}T${time}`, exact: true, x, y, came: "phone", ...more })).report as { id: string; event_id: string; x: number };
  /** Steady wind from 02:00 to 08:00 at the site, every ten minutes. */
  const wind = (from: number, onSite = true) => p.ok("POST", "/api/wind", { siteId: s.id, onSite, rows: Array.from({ length: 37 }, (_, k) => [Date.UTC(2026, 2, 14, 7, k * 10), from, 3]) });
  const events = () => db().prepare("select * from event where workspace_id = ? order by created_at, rowid").all(p.ws) as Record<string, string>[];
  return { p, s, area, report, wind, events };
}

test("the whole way: areas, wind, reports, a named cause, the page and the log", async () => {
  const { p, s, area, report, wind, events } = await start(), pond = await area("West pond", -500, 0, "leachate"); await area("East face", 500, 0, "face"); await area("North flare", 0, 600, "gas");
  await wind(270);
  const a = await report("06:00", 200, 40, { strength: 4, smell: "Rotten eggs", ref: "AQ-1" }), b = await report("06:30", 100, -140, { note: "Windows shut" });
  expect(b.event_id).toBe(a.event_id);
  let text = await words(p, a.event_id);
  expect(text).toContain("Nobody has written down a cause yet."); expect(text).toContain("West pond fits these reports best. The wind fits it for 2 of 2 reports."); expect(text).toContain("from the west at 6.7 mph, measured on the site");
  await p.ok("POST", "/api/activity", { siteId: s.id, areaId: pond.id, starts: `${D}T04:00`, ends: `${D}T07:00`, what: "Pumped down" });
  await p.ok("PATCH", `/api/events/${a.event_id}`, { cause: "area", areaId: pond.id, by: "Rosa Delgado", why: "Smelled it at the berm", done: "Aerator on", visit: "Walked at 8" });
  expect(events()[0]).toMatchObject({ cause: "area", cause_name: "West pond", wind_first: pond.id, settled_by: "Rosa Delgado" });
  text = await words(p, a.event_id);
  for (const t of ["West pond. Written down by Rosa Delgado on", "Why: Smelled it at the berm", "Site visit: Walked at 8", "What was done: Aerator on", "West pond: Pumped down", "Strength 4, strong", "Reference AQ-1", "It does not prove where a smell came from"]) expect(text).toContain(t);
  const log = await (await p.get(`/api/sites/${s.id}/log`)).text();
  expect(log.trim().split(/\r?\n/)).toHaveLength(3); expect(log).toContain("West pond (2 of 2 reports)"); expect(log).toContain("Rosa Delgado");
});

test("every choice in the forms is saved as chosen", async () => {
  const { p, s, area, report, events } = await start();
  for (const kind of Object.keys(kinds)) expect(await area(`Area ${kind}`, 10, 10, kind)).toMatchObject({ kind });
  for (const came of Object.keys(cames)) expect(await report("06:00", 900, 0, { came })).toMatchObject({ came });
  for (const smell of smells) expect(await report("06:00", 900, 0, { smell })).toMatchObject({ smell });
  for (const strength of [null, 1, 2, 3, 4, 5]) expect(await report("06:00", 900, 0, { strength })).toMatchObject({ strength });
  for (const exact of [true, false]) expect(await report("06:00", 900, 0, { exact })).toMatchObject({ exact: +exact });
  for (const zone of zones) expect((await p.ok("PATCH", `/api/sites/${s.id}`, { zone })).site.zone).toBe(zone);
  const id = events()[0]!.id, one = (db().prepare("select id from area where workspace_id = ? limit 1").get(p.ws) as { id: string }).id;
  for (const cause of ["area", "elsewhere", "unknown", "open"]) expect((await p.ok("PATCH", `/api/events/${id}`, { cause, areaId: cause === "area" ? one : null, by: "Rosa" })).event).toMatchObject({ cause, settled_by: cause === "open" ? "" : "Rosa", cause_area: cause === "area" ? one : null });
});

test("a cause needs a person, and an area when it is one", async () => {
  const { p, report } = await start(), r = await report("06:00", 900, 0), url = `/api/events/${r.event_id}`;
  for (const [body, words] of [[{ cause: "elsewhere" }, "by: Write who settled it"], [{ cause: "area", by: "Rosa" }, "areaId: Pick the area"], [{ cause: "the plant next door", by: "Rosa" }, "cause: Pick a cause"]] as const) { const res = await p.call("PATCH", url, body); expect([res.status, (await res.json()).error]).toEqual([400, words]); }
});

test("only ground on the site can be mapped, and the page never points off it", async () => {
  const { p, s, area, report, wind } = await start();
  for (const body of [{ x: 900, y: 0 }, { x: 0, y: -801 }]) { const res = await p.post("/api/areas", { siteId: s.id, name: "Rendering plant", kind: "other", width: 80, ...body }); expect([res.status, (await res.json()).error]).toEqual([400, "That spot is outside your site. Only areas on your own site can be mapped."]); }
  const a = await area("West pond", -500, 0);
  expect((await p.call("PATCH", `/api/areas/${a.id}`, { x: -900 })).status).toBe(400);
  expect((await p.call("PATCH", `/api/sites/${s.id}`, { reach: 400 })).status).toBe(409); expect((await p.call("PATCH", `/api/sites/${s.id}`, { lat: 42 })).status).toBe(409);
  await wind(90); const r = await report("06:00", 900, 0); await report("06:20", 900, 200);
  const text = await words(p, r.event_id); expect(text).toContain("The wind doesn't fit any of your mapped areas for these reports."); expect(text).not.toMatch(/\bsource\b|neighboring|next door|another (plant|business)/i);
});

test("wind from an airport rules on nothing, and a corrected file takes the old one's place", async () => {
  const { p, s, area, report, wind } = await start(); await area("West pond", -500, 0); await area("East face", 500, 0);
  await wind(270, false); const r = await report("06:00", 100, 0); await report("06:20", 100, 200);
  expect(await words(p, r.event_id)).toContain("The wind here was not measured on your site, so it can't rule any area in or out.");
  await wind(270); expect(db().prepare("select count(*) n from wind where workspace_id = ?").get(p.ws)).toEqual({ n: 37 }); expect(await words(p, r.event_id)).toContain("West pond fits these reports best.");
  expect(await p.ok("DELETE", "/api/wind", { siteId: s.id, from: D, to: D })).toEqual({ deleted: 37 });
  expect(await words(p, r.event_id)).toContain("There is no wind on record for the time of these reports");
  expect((await p.call("DELETE", "/api/wind", { siteId: s.id, from: D, to: "2026-03-01" })).status).toBe(400);
});

test("reports gather in events, move between them, and a settled event is left alone", async () => {
  const { p, report, events } = await start(), a = await report("06:00", 900, 0), b = await report("07:30", 900, 0), c = await report("12:00", 900, 0);
  expect(b.event_id).toBe(a.event_id); expect(c.event_id).not.toBe(a.event_id);
  await p.ok("PATCH", `/api/reports/${b.id}`, { event: "own" }); expect(events()).toHaveLength(3);
  await p.ok("PATCH", `/api/reports/${b.id}`, { event: a.event_id }); expect(events()).toHaveLength(2);
  await p.ok("PATCH", `/api/events/${a.event_id}`, { cause: "unknown", by: "Rosa" });
  expect((await report("06:10", 900, 0)).event_id).not.toBe(a.event_id);
  await p.ok("DELETE", `/api/reports/${c.id}`); expect(events().map((e) => e.id)).not.toContain(c.event_id);
});

test("places are rounded before they are kept, and odd places and times are refused", async () => {
  const { p, s, report } = await start(), r = await report("06:00", 912, -288);
  expect(r).toMatchObject({ x: 900, y: -300 }); expect((await p.ok("PATCH", `/api/reports/${r.id}`, { x: 1049 })).report.x).toBe(1000);
  const tomorrow = local(Date.now() + 86_400_000, "America/Chicago");
  for (const [more, words] of [[{ x: 20_000 }, /more than 10 miles/], [{ at: tomorrow }, /not come yet/], [{ at: "2026-03-08T02:30" }, /did not exist/], [{ exact: undefined }, /exact/]] as const) { const res = await p.post("/api/reports", { siteId: s.id, at: `${D}T06:00`, exact: true, x: 900, y: 0, came: "phone", ...more }); expect(res.status).toBe(400); expect((await res.json()).error).toMatch(words); }
  // All or nothing: the bad second line keeps the first out as well.
  const line = { at: `${D}T06:00`, exact: true, x: 900, y: 0, came: "phone" }, count = () => db().prepare("select count(*) n from report where workspace_id = ?").get(p.ws);
  expect((await p.post("/api/reports/import", { siteId: s.id, rows: [line, { ...line, x: 20_000 }] })).status).toBe(400); expect(count()).toEqual({ n: 1 });
  expect(await p.ok("POST", "/api/reports/import", { siteId: s.id, rows: [line, line] })).toEqual({ added: 2 });
});

test("areas and activity change, close and go, but a settled area stays", async () => {
  const { p, s, area, report } = await start(), a = await area("Pond", 0, 0), b = await area("Flare", 100, 0), r = await report("06:00", 900, 0);
  expect((await p.post("/api/areas", { siteId: s.id, name: "pond", kind: "gas", x: 0, y: 0, width: 50 })).status).toBe(409); expect((await p.call("PATCH", `/api/areas/${b.id}`, { name: "POND" })).status).toBe(409);
  await p.ok("PATCH", `/api/events/${r.event_id}`, { cause: "area", areaId: a.id, by: "Rosa" });
  expect((await p.call("DELETE", `/api/areas/${a.id}`)).status).toBe(409); expect((await p.ok("PATCH", `/api/areas/${a.id}`, { closed: true })).area.closed).toBe(1); expect((await p.call("DELETE", `/api/areas/${b.id}`)).status).toBe(200);
  const line = { siteId: s.id, areaId: a.id, starts: `${D}T04:00`, ends: `${D}T07:00`, what: "Pumped" }, { activity } = await p.ok("POST", "/api/activity", line);
  expect((await p.ok("PATCH", `/api/activity/${activity.id}`, { what: "Pumped twice" })).activity.what).toBe("Pumped twice");
  expect((await p.post("/api/activity", { ...line, ends: `${D}T03:00` })).status).toBe(400); expect((await p.call("DELETE", `/api/activity/${activity.id}`)).status).toBe(200);
});

test("nothing of one site lands on another of the same workspace", async () => {
  const { p, area, report } = await start(), a = await area("Pond", 0, 0), r = await report("06:00", 900, 0), two = (await p.ok("POST", "/api/sites", site("Second"))).site.id;
  const far = (await p.ok("POST", "/api/reports", { siteId: two, at: `${D}T06:00`, exact: true, x: 0, y: 0, came: "phone" })).report; expect(far.event_id).not.toBe(r.event_id);
  expect((await p.post("/api/activity", { siteId: two, areaId: a.id, starts: `${D}T04:00`, ends: `${D}T05:00`, what: "x" })).status).toBe(400);
  expect((await p.call("PATCH", `/api/events/${far.event_id}`, { cause: "area", areaId: a.id, by: "Rosa" })).status).toBe(400); expect((await p.call("PATCH", `/api/reports/${far.id}`, { event: r.event_id })).status).toBe(400);
});

test("the sample fills every screen, in the order of its dates", async () => {
  const s = new Browser(); await s.ok("POST", "/api/sample"); const { sites } = await s.ok("GET", "/api/sites"), ws = sites[0].workspace_id;
  const n = (t: string) => (db().prepare(`select count(*) n from ${t} where workspace_id = ?`).get(ws) as { n: number }).n;
  expect([n("area"), n("event"), n("report") > 80, n("activity") > 5, n("wind") > 1000]).toEqual([5, 25, true, true, true]);
  expect(db().prepare("select count(*) n from event where workspace_id = ? and cause = 'open'").get(ws)).toEqual({ n: 2 });
  const times = (db().prepare("select at t from audit where workspace_id = ? order by id").all(ws) as { t: string }[]).map((r) => r.t); expect(times).toEqual(times.toSorted()); expect(times.length).toBeGreaterThan(10);
});
