import { getAreas, getSite, insideSite } from "@/product/book";
import { type AreaRow, NewArea } from "@/product/model";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

export const POST = api(async ({ ws, body }) => {
  const { siteId, ...given } = await body(NewArea), site = getSite(ws, siteId), all = getAreas(ws, site.id);
  insideSite(site, given);
  if (all.length >= 40) throw new Oops(409, "Forty areas is the most for one site.");
  if (all.some((a) => a.name.toLowerCase() === given.name.toLowerCase())) throw new Oops(409, `There is already an area called ${given.name}.`);
  const area = ws.data.insert<AreaRow>("area", { ...given, site_id: site.id });
  ws.record("area.added", `${area.name}, ${site.name}`);
  return { area };
});
