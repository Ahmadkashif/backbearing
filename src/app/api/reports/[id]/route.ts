import { changeReport, getSite, tidy } from "@/product/book";
import { assertCanDelete } from "@/product/finished";
import { type EventRow, ReportChange, type ReportRow } from "@/product/model";
import { api } from "@/server/api";
import { db } from "@/server/db";
import { local } from "@/engine/clock";

export const PATCH = api(async ({ ws, params, body }) => {
  const old = ws.data.get<ReportRow>("report", params.id!, "That report"), given = await body(ReportChange);
  const event = ws.data.get<EventRow>("event", old.event_id);
  if (given.event && given.event !== event.id) assertCanDelete(ws, event, "This report belongs to an event that was settled.", "move it");
  const report = db().transaction(() => changeReport(ws, old, given))(), site = getSite(ws, old.site_id);
  ws.record("report.changed", `${site.name}, ${local(report.at, site.zone).replace("T", " ")}`, old, report);
  return { report };
});
export const DELETE = api(({ ws, params }) => {
  const old = ws.data.get<ReportRow>("report", params.id!, "That report"), site = getSite(ws, old.site_id);
  assertCanDelete(ws, ws.data.get<EventRow>("event", old.event_id), "This report belongs to an event that was settled.");
  ws.data.remove("report", old.id);
  tidy(ws, old.event_id);
  ws.record("report.deleted", `${site.name}, ${local(old.at, site.zone).replace("T", " ")}`);
});
