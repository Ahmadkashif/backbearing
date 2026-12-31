import { getSite, settledIn, when } from "@/product/book";
import { assertCanDelete } from "@/product/finished";
import { ActivityChange, type ActivityRow, type AreaRow } from "@/product/model";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

export const PATCH = api(async ({ ws, params, body }) => {
  const old = ws.data.get<ActivityRow>("activity", params.id!, "That line"), c = await body(ActivityChange), site = getSite(ws, old.site_id);
  if (c.areaId && ws.data.get<AreaRow>("area", c.areaId, "That area").site_id !== site.id) throw new Oops(400, "That area is on another site.");
  const starts = c.starts ? when(site, c.starts) : old.starts, ends = c.ends ? when(site, c.ends) : old.ends;
  if (ends < starts) throw new Oops(400, "It can't end before it starts.");
  const activity = ws.data.update<ActivityRow>("activity", old.id, { area_id: c.areaId ?? old.area_id, starts, ends, what: c.what ?? old.what });
  ws.record("activity.changed", activity.what, old, activity);
  return { activity };
});
export const DELETE = api(({ ws, params }) => {
  const old = ws.data.get<ActivityRow>("activity", params.id!, "That line"), event = settledIn(ws, old.site_id, old.starts, old.ends);
  if (event) assertCanDelete(ws, event, "This line is part of an event that was settled.");
  ws.data.remove("activity", old.id);
  ws.record("activity.deleted", old.what);
});
