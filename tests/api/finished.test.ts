import { expect, test } from "vitest";
import { askOwner } from "@/product/finished";
import { db } from "@/server/db";
import { join, type Person, signUp } from "./helpers";
import { site } from "./isolation-cases";

const lines = (p: Person, action: string) => db().prepare("select user_name, subject from audit where workspace_id = ? and action = ?").all(p.ws, action) as { user_name: string; subject: string }[];
const nameOf = (p: Person) => p.email.split("@")[0];
async function refused(p: Person, method: string, url: string, body?: unknown) { const res = await p.call(method, url, body); expect(res.status).toBe(403); expect((await res.json()).error).toMatch(/Only an owner can [a-z ]+\. Ask person\d+\.$/); }
const D = "2026-03-14";
/** A site with an area, a line of work, six hours of wind and one report. */
async function start() {
  const o = await signUp(), m = await join(o), s = (await o.ok("POST", "/api/sites", site("Kettle Ridge"))).site.id as string;
  const area = (await m.ok("POST", "/api/areas", { siteId: s, name: "Pond", kind: "gas", x: 0, y: 0, width: 80 })).area.id as string;
  const work = (await m.ok("POST", "/api/activity", { siteId: s, areaId: area, starts: `${D}T04:00`, ends: `${D}T07:00`, what: "Pumped" })).activity.id as string;
  await m.ok("POST", "/api/wind", { siteId: s, onSite: true, rows: Array.from({ length: 37 }, (_, k) => [Date.UTC(2026, 2, 14, 7, k * 10), 270, 3]) });
  const { report } = await m.ok("POST", "/api/reports", { siteId: s, at: `${D}T06:00`, exact: true, x: 900, y: 0, came: "phone" });
  const wind = { siteId: s, from: D, to: D }, gone: [string, unknown?][] = [["/api/wind", wind], [`/api/activity/${work}`], [`/api/areas/${area}`], [`/api/reports/${report.id}`]];
  return { o, m, s, gone, report: `/api/reports/${report.id}`, event: `/api/events/${report.event_id}` };
}

test("a member can delete the report, wind and work of an event that was never settled", async () => {
  const { o, m, gone, report } = await start();
  await m.ok("PATCH", report, { event: "own" });
  for (const [url, body] of gone) await m.ok("DELETE", url, body);
  expect(["report", "wind", "activity", "area"].map((k) => lines(o, `${k}.deleted`).length)).toEqual([1, 1, 1, 1]);
});

test("only an owner can take anything out of a settled event, also after it is opened again", async () => {
  const { o, m, s, gone, report, event } = await start(), all = async () => { for (const [url, body] of gone) await refused(m, "DELETE", url, body); await refused(m, "PATCH", report, { event: "own" }); };
  await m.ok("PATCH", event, { cause: "elsewhere", by: "Rosa" });
  await all();
  await m.ok("PATCH", event, { cause: "open" });
  expect(lines(o, "event.reopened")[0].user_name).toBe(nameOf(m));
  await all();
  // Other days, and other changes to the report, stay daily work.
  await m.ok("DELETE", "/api/wind", { siteId: s, from: "2026-03-10", to: "2026-03-12" });
  await m.ok("PATCH", report, { note: "Windows shut" });
  for (const [url, body] of gone) await o.ok("DELETE", url, body);
  expect(lines(o, "report.deleted")[0].subject).toBe("Kettle Ridge, 2026-03-14 06:00");
});

test("the refusal names every owner", async () => {
  const o = await signUp(), two = await join(o, "owner"); await join(o);
  expect(askOwner({ id: o.ws })).toBe(`Only an owner can delete it. Ask ${o.email.split("@")[0]} or ${two.email.split("@")[0]}.`);
});
