import { addReport, getSite } from "@/product/book";
import { NewReport } from "@/product/model";
import { api } from "@/server/api";
import { db } from "@/server/db";

export const POST = api(async ({ ws, body }) => {
  const { siteId, ...given } = await body(NewReport), site = getSite(ws, siteId);
  const report = db().transaction(() => addReport(ws, site, given))();
  ws.record("report.added", `${site.name}, ${given.at.replace("T", " ")}`);
  return { report };
});
