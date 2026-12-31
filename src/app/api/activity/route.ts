import { getSite, when } from "@/product/book";
import { type ActivityRow, type AreaRow, NewActivity } from "@/product/model";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

export const POST = api(async ({ ws, body }) => {
  const { siteId, areaId, what, ...t } = await body(NewActivity), site = getSite(ws, siteId), area = ws.data.get<AreaRow>("area", areaId, "That area");
  if (area.site_id !== site.id) throw new Oops(400, "That area is on another site.");
  const starts = when(site, t.starts), ends = when(site, t.ends);
  if (ends < starts) throw new Oops(400, "It can't end before it starts.");
  const activity = ws.data.insert<ActivityRow>("activity", { site_id: site.id, area_id: area.id, starts, ends, what });
  ws.record("activity.added", `${area.name}: ${what}`);
  return { activity };
});
