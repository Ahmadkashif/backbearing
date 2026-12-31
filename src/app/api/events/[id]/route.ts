import { local } from "@/engine/clock";
import { eventReports, getAreas, getSite, readEvent } from "@/product/book";
import { type AreaRow, causes, type EventRow, Settle } from "@/product/model";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

/** A named person writes down the cause. What the wind put first at that moment is kept beside it. */
export const PATCH = api(async ({ ws, params, body }) => {
  const old = ws.data.get<EventRow>("event", params.id!, "That event"), g = await body(Settle), site = getSite(ws, old.site_id), reports = eventReports(ws, old.id);
  const area = g.cause === "area" ? ws.data.get<AreaRow>("area", g.areaId!, "That area") : null;
  if (area && area.site_id !== site.id) throw new Oops(400, "That area is on another site.");
  const open = g.cause === "open", first = readEvent(ws, reports, getAreas(ws, site.id), old).joined.first ?? "";
  const event = ws.data.update<EventRow>("event", old.id, { cause: g.cause, cause_area: area?.id ?? null, cause_name: area?.name ?? "", wind_first: open ? "" : first, settled_by: open ? "" : g.by, settled_on: open ? "" : local(Date.now(), site.zone).slice(0, 10), why: g.why, done: g.done, visit: g.visit });
  const subject = `${site.name}, ${local(reports[0]!.at, site.zone).replace("T", " ")}`;
  ws.record(open ? (old.cause === "open" ? "event.saved" : "event.reopened") : "event.settled", open ? subject : `${subject}: ${area?.name ?? causes[g.cause].toLowerCase()}`, old, event);
  return { event };
});
