import { addReport, getSite } from "@/product/book";
import { ReportLines } from "@/product/model";
import { api } from "@/server/api";
import { db } from "@/server/db";

export const POST = api(async ({ ws, body }) => {
  const { siteId, rows } = await body(ReportLines), site = getSite(ws, siteId);
  db().transaction(() => { for (const r of rows.toSorted((a, b) => a.at.localeCompare(b.at))) addReport(ws, site, r); })();
  ws.record("reports.pasted", `${rows.length} reports, ${site.name}`);
  return { added: rows.length };
});
