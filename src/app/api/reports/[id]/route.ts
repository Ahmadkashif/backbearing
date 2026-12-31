import { changeReport, getSite, tidy } from "@/product/book";
import { ReportChange, type ReportRow } from "@/product/model";
import { api } from "@/server/api";
import { db } from "@/server/db";
import { local } from "@/engine/clock";

export const PATCH = api(async ({ ws, params, body }) => {
  const old = ws.data.get<ReportRow>("report", params.id!, "That report"), given = await body(ReportChange);
  const report = db().transaction(() => changeReport(ws, old, given))(), site = getSite(ws, old.site_id);
  ws.record("report.changed", `${site.name}, ${local(report.at, site.zone).replace("T", " ")}`, old, report);
  return { report };
});
export const DELETE = api(({ ws, params }) => {
  const old = ws.data.remove<ReportRow>("report", params.id!, "That report"), site = getSite(ws, old.site_id);
  tidy(ws, old.event_id);
  ws.record("report.deleted", `${site.name}, ${local(old.at, site.zone).replace("T", " ")}`);
});
