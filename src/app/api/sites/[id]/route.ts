import { getAreas, getSite } from "@/product/book";
import { type SiteRow, SiteChange } from "@/product/model";
import { api } from "@/server/api";
import { db } from "@/server/db";
import { Oops } from "@/server/errors";

export const PATCH = api(async ({ ws, params, body }) => {
  const old = getSite(ws, params.id!), given = await body(SiteChange);
  // Everything on the map is measured from the middle. Moving it would move the reports too.
  const moved = (given.lat !== undefined && given.lat !== old.lat) || (given.lon !== undefined && given.lon !== old.lon);
  if (moved && (getAreas(ws, old.id).length || db().prepare("select 1 from report where workspace_id = ? and site_id = ?").get(ws.id, old.id))) throw new Oops(409, "The middle of the site can't move once areas or reports are on the map. Everything is measured from it.");
  if (given.reach !== undefined && getAreas(ws, old.id).some((a) => Math.hypot(a.x, a.y) > given.reach!)) throw new Oops(409, "One of your areas would fall outside the site. Give a longer distance, or move the area first.");
  const site = ws.data.update<SiteRow>("site", old.id, given);
  ws.record("site.changed", site.name, old, site);
  return { site };
});
export const DELETE = api(({ ws, params }) => {
  const site = ws.data.remove<SiteRow>("site", params.id!, "That site");
  ws.record("site.deleted", site.name);
}, { owner: true });
