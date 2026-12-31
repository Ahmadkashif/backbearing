import { addReport } from "@/product/book";
import { Neighbor, type SiteRow } from "@/product/model";
import { visitor } from "@/server/api";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";

/** A neighbor's report. The answer says nothing about anyone else's. */
export const POST = visitor<SiteRow>("site", async ({ visit, body }) => {
  const given = await body(Neighbor), shop = { id: visit.workspaceId, data: scoped(visit.workspaceId) };
  db().transaction(() => addReport(shop, visit.row, { ...given, came: "link", ref: "" }))();
  visit.record("Neighbor", "report.added", `${visit.row.name}, ${given.at.replace("T", " ")}`);
  return { ok: true };
});
